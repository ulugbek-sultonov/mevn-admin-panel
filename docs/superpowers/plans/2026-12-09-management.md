# Management Section (users, roles, page × action permissions) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hard-coded admin/editor/viewer roles with DB roles that an admin builds from a page × action permission matrix, plus Users and Roles pages under a new "Management" sidebar section.

**Architecture:** The permission catalog stays in code (`backend/src/common/permissions.js`); roles live in a `roles` collection; users hold `roles: [ObjectId]` and `isActive`. Every authenticated request loads the user with roles from MongoDB, so blocking and permission changes act on the next request. Write actions in Users/Roles are admin-only and can never be granted through a role.

**Tech Stack:** Express 5, Mongoose 9, express-validator, `node:test` (backend); Vue 3.5, Pinia, Vue Router, vue-i18n, Tailwind v4, own UI kit (frontend).

**Spec:** `docs/superpowers/specs/2026-12-09-management-design.md` (Uzbek). Read it before any task.

## Global Constraints

- Do **not** `git commit` or push. Leave all changes in the working tree (user rule overrides any commit step).
- Code, comments, identifiers in English; user-facing API error messages in Uzbek Latin like the existing ones (`"Ruxsat yo'q!"`, `"Rol topilmadi"`).
- Backend layering stays `routes → controller → service → model`; modules in `backend/src/modules/<name>/` with `<name>.routes.js`, `.controller.js`, `.service.js`, `.validators.js`, `.model.js`.
- Frontend rules in `frontend/AGENTS.md`: tokens only (no hex), `components/ui` first, every visible string through i18n in **all three** locale files (`uz`, `ru`, `en`), no axios in components, modules never import each other.
- Permission code format `<page>.<action>`; pages `products, categories, images, users, roles`; actions `read, create, update, delete`.
- Backend tests: all API tests stay in `backend/test/api.test.js` (one file — `node --test` runs files in parallel and they would drop the same `<db>-test` database). Pure unit tests without a DB may go in separate files.
- Backend verification: `cd backend && npm test` → `# fail 0`. Frontend verification: `cd frontend && npx vue-tsc --noEmit` → no output, exit 0.
- Mongo transactions are not available (CI MongoDB is a standalone server); use the compensating check described in Task 5.

## Review Focus

1. **A non-admin with `users.read`/`roles.read` tries a write** (POST/PATCH/DELETE on `/users`, `/roles`) → 403, even if a role was hand-edited in the DB to contain `users.update`. Pinned in Task 4 and Task 5 tests.
2. **An access token issued before the user was blocked** keeps being sent → 401 on the very next request. Pinned in Task 2.
3. **Concurrent or sequential demotion of the last active admin** (block or remove admin role) → 400 and the DB still has one active admin. Pinned in Task 5.
4. **A role whose permissions include only `products.update`** (no read) is saved → stored with `products.read` added. Pinned in Task 1 (unit) and Task 4 (API).
5. **A user with no roles** signs in → sees only the dashboard; `GET /products` → 403, `GET /categories/select-list` → 200. Pinned in Task 3.

---

### Task 1: Permission catalog and helpers

**Files:**
- Modify (rewrite): `backend/src/common/permissions.js`
- Create: `backend/test/permissions.test.js`

**Interfaces:**
- Produces:
  - `CATALOG: ReadonlyArray<{page: string, actions: string[], adminOnly: string[]}>` — exactly:
    `products [read,create,update,delete] adminOnly []`, `categories [read,create,update,delete] []`, `images [read,create,delete] []`, `users [read,create,update] [create,update]`, `roles [read,create,update,delete] [create,update,delete]`.
  - `ALL_PERMISSIONS: string[]` — every `<page>.<action>` in catalog order.
  - `ADMIN_ONLY: ReadonlySet<string>` — `users.create, users.update, roles.create, roles.update, roles.delete`.
  - `normalizePermissions(codes: string[]): string[]` — throws `HttpError` 400 `"Noto'g'ri ruxsatlar"` with `details: {codes: [...offending]}` for unknown or admin-only codes; otherwise adds `<page>.read` for every page that has any code, removes duplicates, returns in `ALL_PERMISSIONS` order.
  - `resolveAccess(roles: Array<{isSystem?: boolean, permissions?: string[]}>): {isAdmin: boolean, permissions: string[]}` — `isAdmin` if any role `isSystem`; admin gets `ALL_PERMISSIONS`; otherwise the union of role permissions in catalog order; codes not in the catalog **and admin-only codes** are dropped (a hand-edited role can never grant an admin-only write).
- Removes: `ROLE_PERMISSIONS`, `ROLES`, `can` (callers are replaced in Task 2/3).

- [ ] **Step 1: Write the failing tests** in `backend/test/permissions.test.js` (`node:test`, no DB):

```js
test("normalizePermissions adds read and orders by catalog", () => {
  assert.deepEqual(normalizePermissions(["products.update", "categories.delete", "products.update"]),
    ["products.read", "products.update", "categories.read", "categories.delete"]);
});
test("normalizePermissions refuses unknown and admin-only codes", () => {
  assert.throws(() => normalizePermissions(["products.fly"]), (e) => e.statusCode === 400 && e.details.codes[0] === "products.fly");
  assert.throws(() => normalizePermissions(["users.read", "users.update"]), (e) => e.details.codes.join() === "users.update");
  assert.deepEqual(normalizePermissions(["users.read", "roles.read"]), ["users.read", "roles.read"]);
});
test("resolveAccess: union for normal roles, everything for a system role", () => {
  assert.deepEqual(resolveAccess([{permissions: ["images.read"]}, {permissions: ["products.read", "images.read", "old.code"]}]),
    {isAdmin: false, permissions: ["products.read", "images.read"]});
  const admin = resolveAccess([{isSystem: true, permissions: []}]);
  assert.equal(admin.isAdmin, true);
  assert.deepEqual(admin.permissions, ALL_PERMISSIONS);
  assert.ok(admin.permissions.includes("roles.delete"));
  assert.deepEqual(resolveAccess([]), {isAdmin: false, permissions: []});
  assert.deepEqual(resolveAccess([{permissions: ["roles.create", "roles.read"]}]).permissions, ["roles.read"]);
});
```

- [ ] **Step 2:** Run `cd backend && node --test test/permissions.test.js` → FAIL (exports missing).
- [ ] **Step 3:** Implement the exports listed above in `permissions.js` (pure module; only import is `HttpError`).
- [ ] **Step 4:** Run `node --test test/permissions.test.js` → all pass. (The API suite is broken until Task 2; that is expected.)

---

### Task 2: Roles in the database, user loading per request, auth responses

**Files:**
- Create: `backend/src/modules/roles/role.model.js`
- Create: `backend/src/modules/roles/role.service.js` (only `ensureAdminRole` in this task; Task 4 adds the rest)
- Modify: `backend/src/modules/auth/user.model.js` — drop `role`; add `roles: [{type: ObjectId, ref: "Role", index: true}]` (default `[]`), `isActive: {type: Boolean, default: true}`; `toJSON` returns only `{id, userName, email}` (used by populated `createdBy`).
- Modify: `backend/src/common/access-token.js` — `signAccessToken(userId)` signs `{id}` only; `verifyAccessToken` returns `{id}` or null.
- Modify: `backend/src/common/middlewares/auth.js`
- Modify: `backend/src/modules/auth/auth.service.js`, `auth.controller.js`
- Modify: `backend/src/server.js`, `backend/src/serverless.js` — call `ensureAdminRole()` after `mongoose.connect` (serverless: inside the cached `connecting` promise, `.then(() => ensureAdminRole())`).
- Modify: `backend/scripts/create-user.js`
- Modify: `backend/test/api.test.js` (setup + auth tests)

**Interfaces:**
- Consumes: `resolveAccess` (Task 1).
- Produces:
  - `Role` model: `{name: String required unique trim maxlength 100, description: String trim maxlength 300 default "", permissions: [String], isSystem: Boolean default false}`, timestamps, `versionKey: false`; `toJSON` keeps `_id`. `export const ADMIN_ROLE_NAME = "admin"`.
  - `ensureAdminRole(): Promise<RoleDocument>` — idempotent `findOneAndUpdate({name: "admin"}, {$setOnInsert: {isSystem: true, permissions: []}}, {upsert: true, returnDocument: "after"})`.
  - `requireAuth(req, res, next)` — verifies token, then `User.findById(id).populate("roles", "name permissions isSystem").lean()`; missing or `isActive === false` → 401; sets `req.user = {id: string, isAdmin: boolean, permissions: Set<string>}`.
  - `requirePermission(code: string)` — requireAuth, then 403 (`HttpError.ForbiddenError()`) unless `req.user.permissions.has(code)`.
  - `toAuthUser(user /* roles populated */): {id, userName, email, isAdmin, roles: [{id, name}], permissions: string[]}` exported from `auth.service.js`. Login, refresh and `GET /auth/me` return this shape as `user`.
  - `authService.upsertUser({email, userName, password, roleIds?: ObjectId[]})` — `roleIds` given → replaces `user.roles`; otherwise unchanged (new user → `[]`).
  - Login: after the password matches, `isActive === false` → 401 `"Foydalanuvchi bloklangan"`; wrong password stays `"Email yoki parol noto'g'ri"`. Refresh: user missing or blocked → 401 `"Sessiya tugagan"`.
  - `create-user`: usage `npm run create-user -- <email> <name> [admin]`; third arg must be exactly `admin` or absent; `admin` → `roleIds: [(await ensureAdminRole())._id]` plus the user's existing roles (union, no duplicates). Prints `User created: <email>` / `Password updated, all sessions closed: <email>` followed by ` (admin)` when the user has the admin role.

- [ ] **Step 1: Update the test setup and write the failing tests** in `api.test.js`:
  - `before`: after `Promise.all(... model.init())`, `const adminRole = await ensureAdminRole();` and create the tester with `upsertUser({..., roleIds: [adminRole._id]})`. Keep `adminRole` in a module-level `let`.
  - Replace the `/auth/me` deep-equal with:
```js
assert.deepEqual(me.body, {
  id: String(userId), userName: "Tester", email: EMAIL, isAdmin: true,
  roles: [{id: String(adminRole._id), name: "admin"}],
  permissions: ALL_PERMISSIONS,
});
```
  - Delete the old `describe("permissions", …)` block (its roles no longer exist).
  - New `describe("blocking", …)`:
```js
test("a blocked user's live access token stops working on the next request", async () => {
  const email = "blocked@example.com";
  const {user} = await authService.upsertUser({email, userName: "B", password: PASSWORD, roleIds: []});
  const {body} = await call("POST", "/auth/login", {body: {email, password: PASSWORD}});
  assert.equal((await call("GET", "/auth/me", {token: body.accessToken})).status, 200);
  await User.updateOne({_id: user._id}, {isActive: false});
  assert.equal((await call("GET", "/auth/me", {token: body.accessToken})).status, 401);
  const relogin = await call("POST", "/auth/login", {body: {email, password: PASSWORD}});
  assert.equal(relogin.status, 401);
  assert.equal(relogin.body.message, "Foydalanuvchi bloklangan");
  const wrong = await call("POST", "/auth/login", {body: {email, password: "Wrong1234"}});
  assert.equal(wrong.body.message, "Email yoki parol noto'g'ri");
});
```
  (import `User` from `../src/modules/auth/user.model.js`, `Role` from `../src/modules/roles/role.model.js`, `ensureAdminRole` from `../src/modules/roles/role.service.js`, `ALL_PERMISSIONS` from `../src/common/permissions.js`.)
- [ ] **Step 2:** Run `cd backend && npm test` → the new/changed tests FAIL.
- [ ] **Step 3:** Implement the model, `ensureAdminRole`, token, middleware, `toAuthUser`, login/refresh changes, bootstrap calls and `create-user` as specified above. Routes keep compiling: in `product/category/image.routes.js` temporarily replace `requirePermission("<x>.write")` with `requireAuth` only for writes — Task 3 sets the real codes. In `demo.service.js` drop `role: "editor"` (Task 3 adds the demo role).
- [ ] **Step 4:** Run `npm test` → `# fail 0`.

---

### Task 3: Action-level catalog routes, select lists, demo role

**Files:**
- Modify: `backend/src/modules/products/product.routes.js`, `categories/category.routes.js`, `category.controller.js`, `category.service.js`, `images/image.routes.js`, `image.controller.js`, `image.service.js`
- Modify: `backend/src/modules/demo/demo.service.js`
- Modify: `backend/test/api.test.js`

**Interfaces:**
- Consumes: `requireAuth`, `requirePermission` (Task 2); `Role` model (Task 2); `normalizePermissions` (Task 1).
- Produces:
  - Route → permission exactly as the spec table: products `GET / and /:id` → `products.read`, `POST` → `.create`, `PATCH` → `.update`, `DELETE` → `.delete`; same for categories; images `GET /` → `images.read`, `POST` → `images.create`, `DELETE` → `images.delete`. For images keep the permission check **before** `uploadImage`.
  - `GET /api/categories/select-list` (requireAuth) → `[{_id, name}]` sorted by `name`; `categoryService.selectList()`.
  - `GET /api/images/select-list?page&limit` (requireAuth) → `{items: [{_id, url}], total, page, limit}`; `imageService.selectList({skip, limit})`. Register `select-list` routes before any `/:id` route.
  - `DEMO_ROLE_NAME = "Kontent menejeri"` in `demo.service.js`; `resetDemo` upserts that role with `normalizePermissions(["products.create","products.update","products.delete","images.create","images.delete","categories.read"])` (overwriting its permissions each reset) and passes `roleIds: [demoRole._id]` to `upsertUser`. It does not touch other roles or users.
  - Test helper (module level in `api.test.js`): `async function loginWith(permissions: string[], tag: string): Promise<{token: string, user: object}>` — `Role.create({name: \`test-${tag}\`, permissions})`, `upsertUser({email: \`${tag}@example.com\`, …, roleIds: [role._id]})`, login, return `{token: body.accessToken, user: body.user}`. Tasks 4 and 5 reuse it.

- [ ] **Step 1: Write the failing tests** — `describe("catalog permissions", …)`:
```js
test("each action needs its own permission", async () => {
  const {token} = await loginWith(normalizePermissions(["products.update"]), "updater");
  assert.equal((await call("GET", "/products", {token})).status, 200);
  assert.equal((await call("POST", "/products", {token, body: {}})).status, 403);
  assert.notEqual((await call("PATCH", "/products/000000000000000000000000", {token, body: {}})).status, 403);
  assert.equal((await call("DELETE", "/products/000000000000000000000000", {token})).status, 403);
  assert.equal((await call("GET", "/categories", {token})).status, 403);
});
test("a user without roles sees select lists only", async () => {
  const {token, user} = await loginWith([], "nobody");
  assert.deepEqual(user.permissions, []);
  assert.equal((await call("GET", "/products", {token})).status, 403);
  assert.equal((await call("GET", "/stats", {token})).status, 200);
  const categories = await call("GET", "/categories/select-list", {token});
  assert.equal(categories.status, 200);
  for (const c of categories.body) assert.deepEqual(Object.keys(c).sort(), ["_id", "name"]);
  const images = await call("GET", "/images/select-list?limit=5", {token});
  assert.equal(images.status, 200);
  assert.equal(images.body.limit, 5);
  for (const i of images.body.items) assert.deepEqual(Object.keys(i).sort(), ["_id", "url"]);
});
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement routes, select-list service methods (`.select("name")` / `.select("fileId")` with the `url` virtual, then map to the exact keys), and the demo role.
- [ ] **Step 4:** `npm test` → `# fail 0`.

---

### Task 4: Roles API

**Files:**
- Create: `backend/src/modules/roles/role.routes.js`, `role.controller.js`, `role.validators.js`; extend `role.service.js`
- Modify: `backend/src/app.js` — mount `app.use("/api/roles", roleRoutes)`
- Modify: `backend/test/api.test.js`

**Interfaces:**
- Consumes: `CATALOG`, `normalizePermissions` (Task 1); `Role`, `ensureAdminRole`, `requirePermission` (Task 2); `loginWith` (Task 3).
- Produces (all JSON):
  - `GET /api/roles` (`roles.read`) → `[{_id, name, description, permissions, isSystem, userCount, createdAt}]`, system role first, then by `name`. `userCount` = number of users (active or not) holding it.
  - `GET /api/roles/catalog` (`roles.read`) → `CATALOG` as is. Registered before `/:id`.
  - `GET /api/roles/:id` (`roles.read`) → same item shape; 404 `"Rol topilmadi"`.
  - `POST /api/roles` (`roles.create`) body `{name, description?, permissions: string[]}` → 201 item. `PATCH /api/roles/:id` (`roles.update`) same fields optional → item. Both pass `permissions` through `normalizePermissions`. Duplicate name → 409 via the existing 11000 handler.
  - `PATCH`/`DELETE` on the system role → 400 `"Tizim rolini o'zgartirib bo'lmaydi"`.
  - `DELETE /api/roles/:id` (`roles.delete`) → 204; when users hold it → 409 `"Rol <n> ta foydalanuvchiga biriktirilgan"`.
  - Validators: `name` string trim 1–100; `description` optional string trim ≤300; `permissions` array of strings (array required on POST, optional on PATCH); `:id` must be a MongoId (400 otherwise).

- [ ] **Step 1: Write the failing tests** — `describe("roles api", …)` using the admin `token` from `login()`:
```js
test("admin builds a role; read is added; admin-only codes are refused", async () => {
  const created = await call("POST", "/roles", {token, body: {name: "Muharrir", permissions: ["products.update"]}});
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.permissions, ["products.read", "products.update"]);
  assert.equal(created.body.userCount, 0);
  const bad = await call("POST", "/roles", {token, body: {name: "Xavfli", permissions: ["roles.update"]}});
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body.details.codes, ["roles.update"]);
  assert.equal((await call("GET", "/roles/catalog", {token})).body.length, 5);
});
test("the system role can't be changed; a role in use can't be deleted", async () => {
  const list = (await call("GET", "/roles", {token})).body;
  assert.equal(list[0].name, "admin");
  assert.equal(list[0].isSystem, true);
  assert.equal((await call("PATCH", `/roles/${list[0]._id}`, {token, body: {name: "x"}})).status, 400);
  assert.equal((await call("DELETE", `/roles/${list[0]._id}`, {token})).status, 400);
  const {user} = await loginWith(["images.read"], "inuse");
  const role = (await call("GET", "/roles", {token})).body.find((r) => r.name === "test-inuse");
  assert.equal(role.userCount, 1);
  assert.equal((await call("DELETE", `/roles/${role._id}`, {token})).status, 409);
});
test("roles.read is not enough to write, even if a role was hand-edited", async () => {
  const reader = await loginWith(["roles.read"], "rolereader");
  assert.equal((await call("GET", "/roles", {token: reader.token})).status, 200);
  assert.equal((await call("POST", "/roles", {token: reader.token, body: {name: "z", permissions: []}})).status, 403);
  await Role.updateOne({name: "test-rolereader"}, {$push: {permissions: "roles.create"}});
  assert.equal((await call("POST", "/roles", {token: reader.token, body: {name: "z", permissions: []}})).status, 403);
});
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. (The hand-edited-role test passes because `resolveAccess` drops admin-only codes — Task 1.)
- [ ] **Step 4:** `npm test` → `# fail 0`.

---

### Task 5: Users API

**Files:**
- Create: `backend/src/modules/users/user.routes.js`, `user.controller.js`, `user.service.js`, `user.validators.js` (the model stays in `modules/auth/user.model.js`)
- Create: `backend/src/common/regex.js` — `export const escapeRegex = (text) => …` (move it from `product.service.js` and import it there)
- Modify: `backend/src/app.js` — mount `/api/users`
- Modify: `backend/test/api.test.js`
- Modify: `backend/ARCHITECTURE.md` (folder tree: `roles/`, `users/`, `common/permissions.js`, `common/regex.js`; the "Rollar" decision row; `requireAuth` now reads the DB), root `AGENTS.md` (`create-user … [admin]`)

**Interfaces:**
- Consumes: `requirePermission`, `ensureAdminRole`, `Role`, `User`, `Session`, `pagination`, `escapeRegex`.
- Produces:
  - User DTO: `{_id, userName, email, isActive, roles: [{_id, name}], createdAt}` (built explicitly in `user.service.js`, never from `toJSON`).
  - `GET /api/users?page&limit&q` (`users.read`) → `{items, total, page, limit}`, newest first; `q` matches `userName` or `email` (case-insensitive, escaped).
  - `GET /api/users/:id` (`users.read`) → DTO; 404 `"Foydalanuvchi topilmadi"`.
  - `POST /api/users` (`users.create`) body `{userName, email, password, roles?: string[], isActive?: boolean}` → 201 DTO. Password rules = `newPassword()` from `auth.validators.js` (export it). Unknown role ids → 400 `details: {fields: ["roles"]}`.
  - `PATCH /api/users/:id` (`users.update`) body all optional, `password` optional with the same rules → DTO.
  - `userService.update(id: string, data: object, actorId: string): Promise<UserDto>`; the controller passes `req.user.id`.
  - Rules on PATCH, in this order:
    1. `id === actorId` and (`isActive === false` or the new `roles` lack the admin role) → 400 `"O'zingizni bloklab yoki adminlikdan chiqarib bo'lmaydi"`.
    2. Apply the update.
    3. If the target had the admin role and was active before, and now is not an active admin: count active admins; if 0 → restore the target's previous `roles`/`isActive` and throw 400 `"Kamida bitta faol admin qolishi kerak"`. (`// ponytail: compensating check instead of a transaction; CI's standalone MongoDB has no transactions.`)
    4. If `password` changed or `isActive` went `true → false` → `Session.deleteMany({user: id})`. Role changes and unblocking don't touch sessions.

- [ ] **Step 1: Write the failing tests** — `describe("users api", …)`:
```js
test("admin creates, edits and blocks a user; blocking ends their sessions", async () => {
  const roleId = (await call("POST", "/roles", {token, body: {name: "Rasmchi", permissions: ["images.create"]}})).body._id;
  const created = await call("POST", "/users", {token, body: {userName: "Ali", email: "ali@example.com", password: "Secret123", roles: [roleId]}});
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.roles, [{_id: roleId, name: "Rasmchi"}]);
  assert.equal(created.body.password, undefined);
  const ali = await call("POST", "/auth/login", {body: {email: "ali@example.com", password: "Secret123"}});
  assert.deepEqual(ali.body.user.permissions, ["images.read", "images.create"]);
  await call("PATCH", `/users/${created.body._id}`, {token, body: {roles: []}});
  assert.equal((await call("GET", "/images", {token: ali.body.accessToken})).status, 403); // next request, same token
  await call("PATCH", `/users/${created.body._id}`, {token, body: {isActive: false}});
  assert.equal(await Session.countDocuments({user: created.body._id}), 0);
  const found = await call("GET", "/users?q=ALI@", {token});
  assert.equal(found.body.items[0].isActive, false);
});
test("users.read can look but not write", async () => {
  const reader = await loginWith(["users.read"], "userreader");
  assert.equal((await call("GET", "/users", {token: reader.token})).status, 200);
  assert.equal((await call("POST", "/users", {token: reader.token, body: {}})).status, 403);
  assert.equal((await call("PATCH", `/users/${userId}`, {token: reader.token, body: {isActive: false}})).status, 403);
});
test("an admin can't lock themselves out, and the last admin can't be demoted", async () => {
  const self = await call("PATCH", `/users/${userId}`, {token, body: {isActive: false}});
  assert.equal(self.status, 400);
  const second = await call("POST", "/users", {token, body: {userName: "Admin2", email: "a2@example.com", password: "Secret123", roles: [String(adminRole._id)]}});
  const a2 = await call("POST", "/auth/login", {body: {email: "a2@example.com", password: "Secret123"}});
  // the second admin demotes the first: allowed, one admin remains
  assert.equal((await call("PATCH", `/users/${userId}`, {token: a2.body.accessToken, body: {roles: []}})).status, 200);
  // the first (now not an admin) can't write any more
  assert.equal((await call("PATCH", `/users/${second.body._id}`, {token, body: {roles: []}})).status, 403);
  // restore for later tests
  await User.updateOne({_id: userId}, {roles: [adminRole._id]});
});
```
  Add one more test for rule 3 by calling `userService.update` directly twice in `Promise.all` from two admins demoting each other, then assert `await User.countDocuments({isActive: true, roles: adminRole._id}) >= 1` and that at least one of the two promises rejected with status 400.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement routes, validators, service, DTO and rules; move `escapeRegex`; update the two docs.
- [ ] **Step 4:** `npm test` → `# fail 0`.

---

### Task 6: Frontend plumbing — permissions in auth, router, menu, catalog pages

**Files:**
- Modify: `frontend/src/models/basic.ts`, `frontend/src/app/config/store/auth.ts`, `frontend/src/app/config/router/index.ts`, `frontend/src/app/config/layouts/menu.ts`, `FullLayout.vue`, `AppHeader.vue`
- Modify: `frontend/src/services/category.service.ts`, `image.service.ts`; `frontend/src/models/catalog.ts`
- Modify: `frontend/src/views/products/{Routes.ts,index.vue,edit.vue,components/ImagePicker.vue,store/index.ts,store/edit.ts}`, `views/categories/{Routes.ts,index.vue}`, `views/images/{Routes.ts,index.vue}`
- Modify: `frontend/src/components/ui/icons.ts` (add `lock` from lucide `Lock`)
- Modify: the three locale files

**Interfaces:**
- Consumes: backend auth `user` shape (Task 2), select lists (Task 3).
- Produces:
  - `type Page = "products" | "categories" | "images" | "users" | "roles"`, `type Action = "read" | "create" | "update" | "delete"`, `type Permission = \`${Page}.${Action}\``; `IUser = {id, userName, email, isAdmin: boolean, roles: {id: string, name: string}[], permissions: Permission[]}`. Remove `Role`.
  - Store: `can(permission: Permission): boolean`, `isAdmin: ComputedRef<boolean>`.
  - Route `meta.permission` = the page's read code (`products.read` on `Products` and `ProductEdit`, `products.create` on `ProductCreate`, `categories.read`, `images.read`); guard redirects to `/` when missing (unchanged logic).
  - `menu.ts`: items gain `permission?: Permission` (catalog items get their `read` code; Dashboard none). `FullLayout` filters items by `auth.can`, drops empty groups and sections. The Management section itself is added in Task 7 (Roles item) and Task 8 (Users item, placed before Roles).
  - `CategoryService.SelectList(): Promise<AxiosResponse<CategoryOption[]>>`, `ImageService.SelectList(params: PageQuery): Promise<AxiosResponse<Paginated<ImageOption>>>`; `CategoryOption = Pick<ICategory, "_id" | "name">`, `ImageOption = Pick<IImage, "_id" | "url">`. Product stores use them; `ImagePicker` and `edit.vue` type images as `ImageOption`.
  - Catalog pages: each button checks its own action (`create` add/upload, `update` pencil and title link, `delete` trash); the actions column shows when `update || delete`.
  - `products/edit.vue`: `readOnly = isEdit && !auth.can("products.update")`; every control gets `:disabled="loading || readOnly"`, the image picker button is disabled, the save button is hidden; the page title uses `products.viewTitle` when read-only.
  - Header badge: `isAdmin` → `$t("common.admin")`; else first role name plus ` +N` when more; nothing when no roles.
  - i18n: remove the old `roles: {admin, editor, viewer}` block; add `common.admin`, `menu.management`, `menu.users`, `menu.roles`, `products.viewTitle`.

- [ ] **Step 1:** Implement the items above.
- [ ] **Step 2:** `cd frontend && npx vue-tsc --noEmit` → no output.
- [ ] **Step 3:** Manual check with `npm run dev` (both apps) as admin and as a user with a role holding only `products.read`: menu shows only Dashboard and Products, product page opens read-only, `/categories` in the address bar lands on `/`.

---

### Task 7: Roles pages

**Files:**
- Create: `frontend/src/services/role.service.ts`, `frontend/src/models/management.ts`, `frontend/src/views/roles/{Routes.ts,index.vue,edit.vue,store/index.ts,components/PermissionMatrix.vue}`
- Modify: `app/config/router/MainRoutes.ts`, `app/config/layouts/menu.ts` — add section `{id: "management", label: "menu.management", icon: "shield", groups: [{items: [{id: "roles", label: "menu.roles", to: {name: "Roles"}, permission: "roles.read"}]}]}`, locale files

**Interfaces:**
- Consumes: Roles API (Task 4); `auth.can`, `auth.isAdmin` (Task 6).
- Produces:
  - `models/management.ts`: `IRole = {_id, name, description, permissions: Permission[], isSystem: boolean, userCount: number, createdAt: string}`, `RoleInput = {name: string, description: string, permissions: Permission[]}`, `CatalogPage = {page: Page, actions: Action[], adminOnly: Action[]}`.
  - `RoleService`: `List()`, `Get(id)`, `Catalog()`, `Create(data: RoleInput)`, `Update(id, data: Partial<RoleInput>)`, `Delete(id)`.
  - Routes: `Roles` `/roles` (`roles.read`), `RoleCreate` `/roles/new` (`roles.create`), `RoleEdit` `/roles/:id` (`roles.read`). Non-admins never get `roles.create`, so `/roles/new` redirects them to `/`.
  - `PermissionMatrix.vue`: props `catalog: CatalogPage[]`, `disabled: boolean`, `v-model: Permission[]`. Rows = catalog pages (label `permissions.pages.<page>`), columns read/create/update/delete (`permissions.actions.<action>`). Cell: action missing → `—`; admin-only → `AppIcon lock` inside `AppTooltip` (`permissions.adminOnly`); else `AppCheckbox`. Checking create/update/delete also checks read; unchecking read clears the row.
  - List page: `AppTable` columns name (link to edit), description, users count, created; system role shows `AppBadge` `roles.system`; add button `v-if="auth.isAdmin"`; delete `AppIconButton` when admin and not system, with `useConfirm` and toast on 409.
  - Edit page: name (`AppInput`), description (`AppTextarea`), matrix. Read-only (fields disabled, no save) when `!auth.isAdmin` or the role `isSystem`; for the system role the matrix shows every grantable box checked (pass `ALL` codes computed from the catalog).
  - i18n keys: `roles.{title, add, editTitle, viewTitle, name, description, users, system, deleted, inUse}`, `permissions.{pages.*, actions.*, adminOnly}` in all three locales.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** `npx vue-tsc --noEmit` → no output.
- [ ] **Step 3:** Manual check as admin: create a role with only `products.update` ticked → after save it shows `read` ticked too; the admin role opens fully ticked and locked; deleting a role in use shows the 409 message.

---

### Task 8: Users pages and README

**Files:**
- Create: `frontend/src/services/user.service.ts`, `frontend/src/views/users/{Routes.ts,index.vue,edit.vue,store/index.ts}`
- Modify: `models/management.ts`, `MainRoutes.ts`, `menu.ts` (Users item `{id: "users", label: "menu.users", to: {name: "Users"}, permission: "users.read"}` before Roles), locale files, root `README.md` ("Roles and permissions" bullet → describe page × action permissions, the Management section, admin-only writes, the demo role "Kontent menejeri"; the `create-user` line → `… "Your Name" admin`)

**Interfaces:**
- Consumes: Users API (Task 5), `RoleService.List()` (Task 7) for the roles select.
- Produces:
  - `IManagedUser = {_id, userName, email, isActive, roles: {_id: string, name: string}[], createdAt}`, `UserInput = {userName: string, email: string, password?: string, roles: string[], isActive: boolean}`.
  - `UserService`: `List(params: PageQuery & {q?: string})`, `Get(id)`, `Create(data: UserInput)`, `Update(id, data: Partial<UserInput>)`.
  - Routes: `Users` `/users` (`users.read`), `UserCreate` `/users/new` (`users.create`), `UserEdit` `/users/:id` (`users.read`).
  - List: search (`AppInput`, debounced like products), `AppTable` columns name (link), email, roles (`AppBadge` per role, `neutral`), status (`AppBadge` success `users.active` / danger `users.blocked`), created; `AppPagination`; add button when admin.
  - Edit: userName, email, password (`users.password` on create — required; `users.newPassword` on edit — optional, sent only when filled), roles (`AppSelect multiple` from `RoleService.List()`), `AppSwitch` active. Read-only when `!auth.isAdmin`. When editing yourself, the active switch is disabled with hint `users.selfHint`. Server 400 messages show as a toast; field errors via `fieldErrors()`.
  - i18n keys: `users.{title, add, editTitle, viewTitle, name, email, password, newPassword, roles, status, active, blocked, selfHint, saved}` in all three locales.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** `npx vue-tsc --noEmit` → no output; `cd backend && npm test` → `# fail 0`.
- [ ] **Step 3:** Manual check as admin: create a user with the "Rasmchi"-like role, sign in as them in a private window → only Dashboard and Images in the menu; block them from the admin window → their next click lands on the login page.
