import {after, before, describe, test} from "node:test";
import assert from "node:assert/strict";

const dbUrl = new URL(process.env.TEST_DB_URL ?? process.env.DB_URL);
if (!dbUrl.pathname.endsWith("-test")) dbUrl.pathname = `${dbUrl.pathname.replace(/\/$/, "") || "/app"}-test`;
process.env.DB_URL = dbUrl.toString();
const testDbName = dbUrl.pathname.slice(1);

const {default: mongoose} = await import("mongoose");
const {default: app} = await import("../src/app.js");
const {default: authService} = await import("../src/modules/auth/auth.service.js");
const {default: Session} = await import("../src/modules/auth/session.model.js");
const {default: Image} = await import("../src/modules/images/image.model.js");

const EMAIL = "tester@example.com";
const PASSWORD = "Secret123";
let server;
let base;
let userId;

async function dropTestDb() {
  // Guard against ever dropping a real database.
  assert.match(mongoose.connection.db.databaseName, /-test$/);
  await mongoose.connection.db.dropDatabase();
}

before(async () => {
  await mongoose.connect(process.env.DB_URL);
  assert.equal(mongoose.connection.db.databaseName, testDbName);
  await dropTestDb();
  // Unique and TTL indexes must exist before the tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  ({user: {_id: userId}} = await authService.upsertUser({email: EMAIL, userName: "Tester", password: PASSWORD, role: "admin"}));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await dropTestDb();
  await mongoose.disconnect();
});

async function call(method, path, {token, cookie, body} = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = `refreshToken=${cookie}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(base + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  const text = await res.text();
  const setCookie = res.headers.getSetCookie().find((c) => /^refreshToken=[^;]/.test(c));
  return {status: res.status, body: text ? JSON.parse(text) : null, cookie: setCookie?.split(/[=;]/)[1]};
}

const login = () => call("POST", "/auth/login", {body: {email: EMAIL, password: PASSWORD}});

describe("auth", () => {
  test("protected routes refuse requests without a token", async () => {
    for (const [method, path] of [
      ["GET", "/stats"],
      ["GET", "/auth/me"],
      ["GET", "/products"],
      ["GET", "/categories"],
      ["GET", "/images"],
      ["POST", "/categories"],
      ["POST", "/products"],
      ["PATCH", "/products/000000000000000000000000"],
      ["DELETE", "/images/000000000000000000000000"],
    ]) {
      assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
    }
  });

  test("wrong password and unknown email get the same 401", async () => {
    const wrong = await call("POST", "/auth/login", {body: {email: EMAIL, password: "Wrong1234"}});
    const unknown = await call("POST", "/auth/login", {body: {email: "nobody@example.com", password: "Wrong1234"}});
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, unknown.body);
  });

  test("login → refresh → logout; the refresh token never reaches the body", async () => {
    const signedIn = await login();
    assert.equal(signedIn.status, 200);
    assert.deepEqual(Object.keys(signedIn.body).sort(), ["accessToken", "user"]);
    assert.ok(signedIn.cookie);

    const me = await call("GET", "/auth/me", {token: signedIn.body.accessToken});
    assert.deepEqual(me.body, {
      id: String(userId),
      userName: "Tester",
      email: EMAIL,
      role: "admin",
      permissions: ["products.write", "categories.write", "images.write"],
    });

    const refreshed = await call("POST", "/auth/refresh", {cookie: signedIn.cookie});
    assert.equal(refreshed.status, 200);
    assert.notEqual(refreshed.cookie, signedIn.cookie);

    assert.equal((await call("POST", "/auth/logout", {cookie: refreshed.cookie})).status, 204);
    assert.equal((await call("POST", "/auth/refresh", {cookie: refreshed.cookie})).status, 401);
  });

  test("a rotated token used again closes every session of the user", async () => {
    const {cookie: first} = await login();
    const {cookie: second} = await call("POST", "/auth/refresh", {cookie: first});

    // Inside the grace period (parallel tabs) the old token is refused but nothing is closed.
    assert.equal((await call("POST", "/auth/refresh", {cookie: first})).status, 401);

    // Pretend the rotation happened a minute ago, i.e. someone replays a stolen token.
    await Session.updateMany({user: userId, rotatedAt: {$ne: null}}, {rotatedAt: new Date(Date.now() - 60_000)});
    assert.equal((await call("POST", "/auth/refresh", {cookie: first})).status, 401);
    assert.equal((await call("POST", "/auth/refresh", {cookie: second})).status, 401, "current session closed too");
  });
});

describe("data integrity", () => {
  let token;
  before(async () => {
    token = (await login()).body.accessToken;
  });

  test("duplicate category names are refused", async () => {
    assert.equal((await call("POST", "/categories", {token, body: {name: "Gullar"}})).status, 201);
    assert.equal((await call("POST", "/categories", {token, body: {name: "Gullar"}})).status, 409);
  });

  test("fields the client must not set are dropped, and used category/image can't be deleted", async () => {
    const category = (await call("POST", "/categories", {token, body: {name: "Daraxtlar"}})).body;
    // An image record without a real file: nothing in this test reaches Appwrite.
    const image = await Image.create({fileId: "test-file", uploadedBy: userId});

    const created = await call("POST", "/products", {
      token,
      body: {
        title: "Archa",
        description: "Yashil",
        category: category._id,
        image: String(image._id),
        price: 100,
        size: "L",
        createdBy: "000000000000000000000000",
        _id: "000000000000000000000001",
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.createdBy.id, String(userId));
    assert.notEqual(created.body._id, "000000000000000000000001");

    const spoof = await call("PATCH", `/products/${created.body._id}`, {token, body: {createdBy: "000000000000000000000000"}});
    assert.equal(spoof.body.createdBy.id, String(userId));

    assert.equal((await call("DELETE", `/categories/${category._id}`, {token})).status, 409);
    assert.equal((await call("DELETE", `/images/${image._id}`, {token})).status, 409);

    assert.equal((await call("DELETE", `/products/${created.body._id}`, {token})).status, 204);
    assert.equal((await call("DELETE", `/categories/${category._id}`, {token})).status, 204);
  });

  test("products reject unknown references and broken discounts", async () => {
    const category = (await call("POST", "/categories", {token, body: {name: "Butalar"}})).body;
    const image = await Image.create({fileId: "test-file-2"});
    const valid = {title: "A", description: "B", category: category._id, image: String(image._id), price: 1, size: "M"};

    const unknown = await call("POST", "/products", {token, body: {...valid, category: "000000000000000000000000"}});
    assert.equal(unknown.status, 400);
    assert.deepEqual(unknown.body.details.fields, ["category"]);

    const reversed = await call("POST", "/products", {
      token,
      body: {...valid, discountPercent: 10, discountStart: "2030-02-01", discountEnd: "2030-01-01"},
    });
    assert.equal(reversed.status, 400);
    assert.equal(reversed.body.details.errors[0].path, "discountEnd");
  });
});

describe("permissions", () => {
  const loginAs = async (role) => {
    const email = `${role}@example.com`;
    await authService.upsertUser({email, userName: role, password: PASSWORD, role});
    return (await call("POST", "/auth/login", {body: {email, password: PASSWORD}})).body;
  };

  test("each role gets exactly the writes it is granted", async () => {
    const editor = await loginAs("editor");
    assert.equal(editor.user.role, "editor");
    assert.deepEqual(editor.user.permissions, ["products.write", "images.write"]);
    assert.equal((await call("GET", "/categories", {token: editor.accessToken})).status, 200);
    assert.equal((await call("POST", "/categories", {token: editor.accessToken, body: {name: "Taqiq"}})).status, 403);
    // Passes the permission check and fails validation: the role may write products.
    assert.equal((await call("POST", "/products", {token: editor.accessToken, body: {}})).status, 400);

    const viewer = await loginAs("viewer");
    assert.equal((await call("GET", "/products", {token: viewer.accessToken})).status, 200);
    assert.equal((await call("POST", "/products", {token: viewer.accessToken, body: {}})).status, 403);
    assert.equal((await call("DELETE", "/images/000000000000000000000000", {token: viewer.accessToken})).status, 403);
  });

  test("a user saved before roles existed is a viewer", async () => {
    const {user} = await authService.upsertUser({email: "old@example.com", userName: "Old", password: PASSWORD});
    await mongoose.connection.db.collection("users").updateOne({_id: user._id}, {$unset: {role: ""}});
    const {body} = await call("POST", "/auth/login", {body: {email: "old@example.com", password: PASSWORD}});
    assert.equal(body.user.role, "viewer");
    assert.equal((await call("POST", "/categories", {token: body.accessToken, body: {name: "Eski"}})).status, 403);
  });
});

describe("stats", () => {
  test("GET /stats returns inventory, byCategory, lowStockItems and createdByDay", async () => {
    const {body: {accessToken: token}} = await login();
    const {body: before} = await call("GET", "/stats", {token});
    const today = new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Tashkent"}).format(new Date());
    const beforeToday = before.createdByDay.find((d) => d.date === today) ?? {products: 0, images: 0};

    const {body: cat} = await call("POST", "/categories", {token, body: {name: "StatsCat"}});
    const img = await Image.create({fileId: "stats-file"});

    const now = Date.now();
    const base = {category: cat._id, image: img._id, price: 100, description: "Desc", size: "M"};
    await call("POST", "/products", {token, body: {...base, title: "Out", stock: 0, isActive: false}});
    await call("POST", "/products", {token, body: {...base, title: "Low", stock: 3, isActive: true}});
    await call("POST", "/products", {
      token,
      body: {
        ...base,
        title: "Disc",
        stock: 10,
        isActive: true,
        discountPercent: 10,
        discountStart: new Date(now - 60_000).toISOString(),
        discountEnd: new Date(now + 60_000).toISOString(),
      },
    });
    await call("POST", "/products", {token, body: {...base, title: "DiscNoDates", stock: 5, isActive: true, discountPercent: 15}});

    const {status, body: after} = await call("GET", "/stats", {token});
    assert.equal(status, 200);
    assert.deepEqual(
      {
        value: after.inventory.value - before.inventory.value,
        active: after.inventory.active - before.inventory.active,
        inactive: after.inventory.inactive - before.inventory.inactive,
        lowStock: after.inventory.lowStock - before.inventory.lowStock,
        outOfStock: after.inventory.outOfStock - before.inventory.outOfStock,
        onDiscount: after.inventory.onDiscount - before.inventory.onDiscount,
      },
      {value: 1800, active: 3, inactive: 1, lowStock: 2, outOfStock: 1, onDiscount: 2},
    );
    const statsCat = after.byCategory.find((c) => c.name === "StatsCat");
    assert.ok(statsCat);
    assert.equal(statsCat.count, 4);
    assert.deepEqual(
      after.lowStockItems.map((i) => i.stock),
      [0, 3, 5],
    );
    const afterToday = after.createdByDay.find((d) => d.date === today);
    assert.ok(afterToday);
    assert.equal(afterToday.products - beforeToday.products, 4);
    assert.equal(afterToday.images - beforeToday.images, 1);
  });
});
