# ImageGen

## Stack

- **Language / Runtime**: TypeScript on Node.js 24 LTS
- **Framework**: Next.js 16 (App Router), single monolith app (frontend and backend together)
- **Key dependencies**: `ai` (Vercel AI SDK), `@ai-sdk/fal` (fal.ai provider, `flux/schnell` model), React 19
- **Package manager**: npm

## Build approach

Tracer Bullet, a thin real thread through prompt, API, and image first, then grow.

## Commands

```bash
# Install
npm install

# Dev server
npm run dev

# Build
npm run build

# Lint
npm run lint

# Format check
npm run format:check

# Type check
npm run typecheck

# Unit and integration tests
npm test

# Browser tests
npx playwright test
```

## Specs

Stored in `docs/specs/`. A spec is either `docs/specs/NNNN-title.md` or a directory with `index.md`.

## Rules

- Folder by feature: colocate a feature's route handler, components, and helpers together rather than splitting by layer (controllers/services/repos).
- Type strictness: strict TypeScript everywhere (`strict: true` already set in `tsconfig.json`), no `any`, exhaustive types.
- Named exports only, no default exports.
- One consistent error handling pattern from the API route to the UI: `/api/generate` returns JSON `{ error: string }` on failure with a status code (`400` invalid prompt, `502` provider failure) and the UI branches on it, per the stack spec.
- Validate environment variables at startup / at request time: the route handler checks `process.env.FAL_KEY` is set and fails loudly (`502` with a clear message) rather than letting a confusing provider error surface.
- Accessibility baseline (WCAG AA): base components handle focus and keyboard.
- Linting and formatting: ESLint (`eslint-config-next`, already installed) plus Prettier for formatting.
- Pre-commit checks: lint, format, and typecheck on every commit.
- Testing: Vitest with Testing Library runs unit and integration tests from `test/`; Playwright runs Chromium browser tests from `e2e/`. Their configuration lives in `vitest.config.mjs` and `playwright.config.ts`.
- Generation V1 contract: `POST /api/generate` accepts a prompt only, limits it to 1000 characters, and generates a fixed 1024x1024 image through `fal-ai/flux/schnell`.
- Provider calls time out after 30 seconds with no retry. Keep the current prompt and result in browser memory only.
- Continuous integration: not yet set up; local checks only for now.

## Git

- integration: on
- branch prefix: feat/
- commit: per-milestone

## Agent skills

- [ai-sdk](.agents/skills/ai-sdk/): `vercel/ai`, Vercel AI SDK conventions (`generateImage`, providers, tool calling)
- [fal-models-catalog](.agents/skills/fal-models-catalog/): `fal-ai-community/skills`, choosing the right fal.ai endpoint for a task
- [fal-prompting](.agents/skills/fal-prompting/): `fal-ai-community/skills`, model family specific prompt craft for fal.ai endpoints
- [migrate-ai-sdk-v6-to-v7](.agents/skills/migrate-ai-sdk-v6-to-v7/): `vercel/ai`, migration guidance bundled with the ai-sdk skill
- [vitest](.agents/skills/vitest/): `antfu/skills`, Vitest testing conventions, matches the unit and integration testing gate
- [eslint-prettier-config](.agents/skills/eslint-prettier-config/): `patricio0312rev/skills`, ESLint and Prettier configuration conventions

MCP servers: fal.ai (connected)

## Context files

<!-- Nested AGENTS.md files are listed here as they are created -->

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
