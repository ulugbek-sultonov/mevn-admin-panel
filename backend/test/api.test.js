// End-to-end checks for the flows where a bug costs the most: auth, sessions and
// data integrity. Runs the real app against a separate database that is dropped
// before and after: `npm test`. Needs the same .env as the app.
import {after, before, describe, test} from "node:test";
import assert from "node:assert/strict";

// Point the app at <db>-test before config/env.js reads DB_URL.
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
  ({user: {_id: userId}} = await authService.upsertUser({email: EMAIL, userName: "Tester", password: PASSWORD}));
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
    assert.deepEqual(me.body, {id: String(userId), userName: "Tester", email: EMAIL});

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
