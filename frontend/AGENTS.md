# MEVN Admin Panel — frontend

Vue 3 rewrite of the Nuxt frontend in `../../admin-panel-MEVN-stack-/frontend`. Talks to the Express
API in `../backend`: products, categories, images, auth.

- Architecture follows IHMA `ihma_cdc_frontend` (module folders, services, Pinia).
- Design follows `../../react-ui-kit` (Figma tokens, Tailwind v4 classes); its components are ported to Vue here.

## 1. Stack

- Vue 3.5 (`<script setup lang="ts">`), TypeScript, Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`), no prefix, design tokens as CSS variables
- Pinia, Vue Router, Axios, vue-i18n (`uz` default, `ru`, `en`)

## 2. Layout

```text
src/
├── app/
│   ├── config/
│   │   ├── i18n/            # createI18n + locales/{uz,ru,en}.ts
│   │   ├── layouts/         # FullLayout.vue (sidebar + header), menu.ts
│   │   ├── router/          # index.ts (auth guard), MainRoutes.ts
│   │   └── store/           # app-wide Pinia stores (auth.ts)
│   └── styles/              # tokens.css, themes.css, main.css
├── components/
│   ├── ui/                  # design-system primitives (App*.vue), barrel index.ts
│   └── widgets/             # layout widgets (sidebar, toolbar, theme toggle)
├── composables/             # shared logic (useToast, useConfirm, useDismissable…)
├── models/                  # shared types
├── services/                # api.service.ts (axios instance) + <entity>.service.ts
├── utils/                   # cn() and other pure helpers
└── views/<module>/          # one folder per page module
```

### Module pattern (`src/views/<module>/`)

```text
views/products/
├── components/   # module-only components
├── models/       # constants.ts, types.ts
├── store/        # index.ts (list state), edit.ts (form state) — only when the page needs one
├── index.vue     # list page
├── edit.vue      # create / edit page
└── Routes.ts     # route records, spread into app/config/router/MainRoutes.ts
```

- Modules never import from each other. Shared code goes to `components/`, `composables/`, `models/`.
- No axios calls in components: `services/<entity>.service.ts` → store/composable → component.
- A new module: add `Routes.ts` to `MainRoutes.ts` and its menu item to `app/config/layouts/menu.ts`.

## 3. Design rules

- Colours, radii, shadows, spacing only through tokens: `bg-(--color-bg-surface)`, `rounded-md`,
  `shadow-(--shadow-popover)`, `gap-(--space-8)`. No hex, no raw palette classes (`bg-gray-100`).
- Radii use the short class (`rounded-xs` … `rounded-3xl`): Tailwind already reads them from `var(--radius-*)`,
  which `tokens.css` overrides, so `rounded-(--radius-md)` is the same class written longer (the editor flags it).
  `--radius-full` is not a Tailwind theme key: keep `rounded-(--radius-full)` or use `rounded-full`.
- Typography through the utilities in `main.css`: `text-heading-page`, `text-body`, `text-caption-medium`…
- Use `components/ui` before writing markup. Port a missing component from `../../react-ui-kit/src/components`
  keeping its class strings, so the look stays identical.
- Merge conflicting classes with `cn()` (`@/utils/cn`); never build class names at runtime.
- Icons: `<AppIcon name="…">`. They come from `lucide-vue-next` (the Figma set is Lucide at stroke 1.75); a new icon is one import plus one line in `components/ui/icons.ts`. No SVG files.
- Theme: `data-theme` / `data-accent` / `data-radius` / `data-font-size` on `<html>` (`useThemeSettings`).

## 4. i18n

Every visible string goes through `t()` / `$t()`, with the key added to all three locale files.

## 5. Commands

- `npm run dev` — dev server on :5173 (backend `.env` needs `CLIENT_URL=http://localhost:5173` for CORS)
- `npm run typecheck`, `npm run build`
- `.env`: `VITE_API_URL` — backend origin without `/api`
