<!-- BEGIN:virastack-ai -->
# ViraStack AI

## Commands

- **Install:** `pnpm install`
- **Dev:** `pnpm dev`
- **Validate:** `pnpm lint && pnpm typecheck`
- **Test:** `pnpm test`
- **Test one file:** `pnpm vitest run <path>`
- **Build:** `pnpm build`

## Sessions

- When the work is done and its PR is merged, stop the dev server (localhost) this session started. Don't leave finished servers running.

## Precedence

- Your project's own instructions override ViraStack rules; mention any conflict.
- Framework docs decide API facts.

## Rules

- **Claude Code:** `.claude/rules/virastack/` (loaded automatically)
- **Other agents:** read the "Always" rules at the start of every task and the matching rule before editing, from `.claude/rules/virastack/`.

| Rule | Use when |
| :--- | :------- |
| `core` | Always. Working agreement, naming, exports and error handling for every task. |
| `architecture` | Always. Where code lives in src/, feature boundaries and import rules. |
| `typescript` | Writing TypeScript types and Zod 4 schemas: strict mode, unions, inference. |
| `react` | Writing React 19 components and hooks: state, effects, composition, React Compiler. |
| `tanstack-start` | Working on TanStack Start routes, loaders, server functions, middleware and head/SEO. |
| `ui` | Building UI with shadcn/ui and Tailwind CSS 4: components, styling, states, accessibility. |
| `forms` | Building forms with React Hook Form and Zod: schemas, defaults, submission, server errors. |
| `api` | Writing HTTP calls with the native fetch wrapper in src/lib/api.ts: endpoints, Zod parsing, ApiError. |
| `server-state` | Fetching and caching server data with TanStack Query 5: queryOptions, hooks, mutations, invalidation. |
| `client-state` | Writing Zustand 5 stores: placement, actions, server rendering and persist. |
| `i18n` | Working with translations (next-intl or Paraglide JS): message files, keys, locales. |
| `testing` | Writing tests with Vitest, Testing Library and MSW. |
| `performance` | Improving Core Web Vitals (LCP, INP, CLS): images, fonts, scripts, bundle size. |
<!-- END:virastack-ai -->

## Merging and deploys

Every merge to `master` triggers a paid Vercel production build, so merges are batched into release days (once or twice a week).

- Finish work by pushing the branch and opening a PR. Never merge it on your own.
- When the user asks to merge, even in passing ("merge it", "ship it"), ask for explicit confirmation first and merge only after a clear yes. Approval for one PR does not cover others.
- Do nothing else that triggers a production deploy (pushing to `master`, redeploying, deploy hooks) without the same confirmation.

## Features and shared code

Project additions to the ViraStack `architecture` rule, until the rule itself covers them.

- A feature is the largest meaningful domain (`profile`, `account`, `leaderboard`, `league`, `duel`, `recap`, `site` for the content pages, `og`, `jobs`), not a page: a route may compose several features. New work joins the domain it belongs to or opens a new one; never grow one feature into the whole site.
- Code used by two or more features moves to the shared `src/` folders, grouped in subfolders when a topic has several files (`src/components/shared/player/`, `src/helpers/scoring/`).
- `api/` and `server/`, both in a feature and in `src/`:
  - `api/`: what the browser side calls: `*.queries.ts` (TanStack Query options), `*.functions.ts` (`createServerFn`) and query keys. Hooks and components import only these.
  - `server/`: server-only code (database stores, caches, GitHub requests, image rendering, cron work), every file named `*.server.ts(x)`. TanStack Start's import protection keeps `*.server.*` out of the browser bundle: a production build fails on such an import. Only server function handlers, server routes and other server files import them.
- `eslint.config.js` enforces the boundaries: a feature never imports another feature, and the shared folders (`src/api` and `src/server` included) never import a feature. Suite-wide tests in `src/test` may read several features.
