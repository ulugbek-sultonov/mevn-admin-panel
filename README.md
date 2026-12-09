# MEVN Admin Panel

[![CI](https://github.com/ulugbek-sultonov/mevn-admin-panel/actions/workflows/ci.yml/badge.svg)](https://github.com/ulugbek-sultonov/mevn-admin-panel/actions/workflows/ci.yml)

An admin panel for a product catalogue: products, categories and images. A Vue 3 SPA on
top of an Express 5 + MongoDB API, deployed to Vercel as a single project.

**Live demo: [admin.sultonovdev.uz](https://admin.sultonovdev.uz)**. The login page has a
"Sign in to the demo" button. Demo data is reset every night, so feel free to change things.

## Stack

| | |
|---|---|
| Frontend | Vue 3.5 (`<script setup>`, TypeScript), Vite, Pinia, Vue Router, vue-i18n, Tailwind CSS v4 |
| Backend | Node.js, Express 5, Mongoose, express-validator, JWT, bcrypt, Multer |
| Storage | MongoDB Atlas, Appwrite Storage (images), SMTP (password reset) |
| Infra | Vercel (static site + serverless function + cron), GitHub Actions |

## Features

- **Catalogue:** products with category, image, stock, active flag and a scheduled
  discount (the discounted price is computed on read, so it never goes stale);
  search, category filter and pagination on the server.
- **Images:** upload to Appwrite (5 MB, images only); an image or category that is still
  used by a product can't be deleted.
- **Dashboard:** totals plus items created in the last 24 hours and 3 days.
- **Roles and permissions:** admin, editor and viewer. Every write route checks a
  permission code (`products.write`, `categories.write`, `images.write`); the UI hides what
  the role can't do. The demo account is an editor, so categories are read-only there.
- **Own UI kit:** 27 components (table, dialog, select, toast, tooltip…) built on
  design tokens; light/dark theme with accent, radius and font-size presets.
- **Three languages:** Uzbek, Russian, English.

## Security

- Short-lived JWT access token, refresh token in an `httpOnly` cookie.
- **Refresh token rotation with reuse detection:** the database keeps only a SHA-256 of
  each token; presenting an already rotated token closes every session of that user.
  Parallel refreshes from two tabs are claimed atomically and are not mistaken for theft.
- Sessions expire through a MongoDB TTL index; a password reset signs out every device.
- Login and password reset are rate-limited; wrong password and unknown email get the
  same answer, so the API doesn't reveal which accounts exist.
- Every body, param and query goes through a validator; services only accept whitelisted
  fields (a client can't set `createdBy`, for example).
- Public registration is closed: accounts are created with a CLI script.

## Architecture

```mermaid
flowchart LR
  FE["Vue SPA"] -->|"JSON · Bearer access<br/>httpOnly refresh cookie"| API["Express 5<br/>routes → controller → service → model"]
  API --> DB[("MongoDB")]
  API --> ST[("Appwrite Storage")]
  API --> SMTP[("SMTP")]
```

The backend is grouped by domain (`modules/products`, `modules/auth`…), not by technical
layer, with strict `routes → controller → service → model` layering. Rules like uniqueness
and expiry live in MongoDB indexes, not in application code. The full write-up, including
what was deliberately left out and why: [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md).
Frontend conventions: [frontend/AGENTS.md](frontend/AGENTS.md).

```
api/index.js      Vercel function entry: runs backend/ for /api/*
backend/          Express API, tests, scripts
frontend/         Vue SPA, built into frontend/dist
vercel.json       build, rewrites and the nightly demo-reset cron
```

## Running locally

Needs Node.js 22 and MongoDB (local or Atlas).

```bash
# API on :8080
cd backend
cp .env.example .env              # fill in DB_URL, JWT secret, Appwrite keys
npm install
npm run create-user -- you@example.com "Your Name" admin   # asks for a password
npm run dev

# UI on :5173
cd frontend
cp .env.example .env              # VITE_API_URL=http://localhost:8080
npm install
npm run dev
```

## Tests

```bash
cd backend && npm test
```

API tests run the real app against a separate `<db>-test` database that is dropped before
and after the run. They cover the paths where a bug costs the most: auth, session
rotation and theft detection, and data integrity. CI runs them against a MongoDB service
container on every push, and type-checks and builds the frontend.
