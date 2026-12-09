# MEVN Admin Panel (`mevn-admin-panel`)

Admin panel for products, categories and images. One repository, two apps:

| Folder | What | Rules |
|---|---|---|
| `frontend/` | Vue 3 + Vite SPA | [frontend/AGENTS.md](frontend/AGENTS.md) |
| `backend/` | Express 5 + MongoDB API (`/api/*`), rebuilt from `../admin-panel-MEVN-stack-/backend` | [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md) |

Each app has its own `package.json`, `node_modules` and `.env` (see `.env.example`). Run them separately:

- `cd backend && npm run dev` — API on :8080
- `cd frontend && npm run dev` — UI on :5173 (`VITE_API_URL=http://localhost:8080`)
- `cd backend && npm test` — API tests against a separate `<db>-test` database
- `cd backend && npm run create-user -- <email> <name> [admin|editor|viewer]` — add a user, reset their password or change their role (public register is closed; a new user without a role is a viewer)

Backend architecture, migration phases and the Vercel deploy: [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md).

Deploy: one Vercel project from the repo root (`vercel.json`, `api/index.js`); `frontend/dist` is the site, `/api/*` runs `backend/` as a function.
