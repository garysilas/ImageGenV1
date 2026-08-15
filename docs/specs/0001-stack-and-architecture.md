# 0001. Adopt Next.js with fal.ai for the ImageGen stack

**Date**: 2026-08-10
**Status**: In Progress

## Summary

ImageGen will be one small Next.js app (frontend and backend together, no separate service). The
first real image comes from fal.ai (the flux schnell model), called server side through the
Vercel AI SDK so the API key never reaches the browser. There is no database for V1; the current
prompt and result live only in the browser's memory while the page is open. This keeps the
tracer bullet (a thin, real, end to end thread) as small as it can be while still being a real
working app, not a mockup.

## Context

ImageGen is a small local single user web app: a prompt goes in, one real image comes back. V1 is
scoped to the thinnest real thread on purpose (no history, no accounts, no save, no deployment),
so the stack choice should optimize for the smallest number of moving parts that still produces a
genuine, working generation, not for scale or team size (there is no team; there is one developer
learning the workflow).

The project has no existing code, no `AGENTS.md`, and no prior stack commitments; every layer is
open. The main forces at play are: keep the provider API key off the client, keep the dev loop to
one command, and avoid infrastructure (a database, a queue, containers) the scope has not asked
for yet. Not deciding blocks the scaffold task and every later feature, since nothing else in the
scope can be built without a runnable project to build on.

## Options considered

### Option 1: Single Next.js app + fal.ai via the Vercel AI SDK

One Next.js (App Router) project. The UI (prompt box, submit, result view) and a single API route
handler live in the same app; the route handler calls fal.ai's `flux/schnell` model through the
Vercel AI SDK's `generateImage`, keeping the `FAL_KEY` server side only.

**Pros**:

- One process, one dev command (`npm run dev`); nothing else to run or configure locally.
- The AI SDK gives one call shape (`generateImage`) across providers, so trying OpenAI or Stability
  later is a model string change, not a rewrite.
- fal's flux schnell tier is built for low latency, which matters for a tracer bullet's first real
  call: fast feedback while the rest of the thread is still thin.

**Cons**:

- Framework specific: swapping Next.js itself later (not just the provider) means moving the API
  route and the UI together.
- The AI SDK is one more dependency between the app and fal's raw API; a raw REST call would be
  one dependency fewer at the cost of writing that request/response handling by hand.

### Option 2: Single Next.js app + OpenAI Images API directly

Same shape as Option 1, but call OpenAI's `gpt-image-2` directly (or through the AI SDK's OpenAI
provider) instead of fal.ai.

**Pros**:

- Also a single synchronous call, no job polling; simplest possible provider integration.
- Widely documented, predictable per image pricing.

**Cons**:

- Slower to iterate against during development than fal's fastest tier (fal schnell is built for
  low latency; OpenAI's synchronous call is a few seconds, still fine, just not the fastest).
- Fewer model choices if V1 later wants a specific visual style fal's catalog covers.

### Option 3: Separate Vite and React frontend + a small Express backend

A frontend app and a standalone backend service, run together locally, each with its own dev
command (or a concurrently script).

**Pros**:

- A cleaner boundary if the backend is ever expected to grow into its own service, or serve a
  second client.
- Framework agnostic backend; not tied to Next.js conventions.

**Cons**:

- Two processes and two dev commands (or a wrapper script) for no benefit at this size; the scope
  is explicit that history, accounts, and multi client support are all deferred.
- More boilerplate for the same one endpoint Option 1 gets from a single Next.js route handler.

## Decision

**Chosen option**: Option 1: Single Next.js app + fal.ai via the Vercel AI SDK

ImageGen is one Next.js (App Router) app. A single Route Handler (`POST /api/generate`) receives
the prompt, calls fal.ai's `flux/schnell` model through the Vercel AI SDK's `generateImage`, and
returns the image or an error. There is no database; the browser holds the current generation in
memory only. No auth, no deployment, no background job system: none of these are in scope for V1.

**Implementation skills**: `ai-sdk` (`vercel/ai`, `.agents/skills/ai-sdk/`) · `fal-models-catalog`
(`fal-ai-community/skills`, `.agents/skills/fal-models-catalog/`) · `fal-prompting`
(`fal-ai-community/skills`, `.agents/skills/fal-prompting/`)

## Rationale

The scope calls for the thinnest real thread, not the most capable stack, so every layer was
picked for the fewest moving parts that still produce a genuine result. A single Next.js app beats
a split frontend and backend here because the only integration V1 needs is one endpoint calling
one provider; a service boundary earns its keep only once there is a second client or a real scale
bottleneck, and V1 has neither by design (Options considered). fal.ai's `flux/schnell` beat OpenAI
and Stability on latency, the dimension that most affects how quickly the tracer bullet's first
real call gives feedback during development, and beat Replicate by avoiding an async job and
polling API shape a V1 tracer bullet does not need. Routing the call through the Vercel AI SDK
rather than fal's raw REST API trades one dependency for a call shape (`generateImage`) that stays
identical if a later slice swaps providers, which is cheap insurance given the scope leaves the
provider choice open to revisit. No database, because the scope explicitly defers history and
save; adding persistence now would be building for a requirement that does not exist yet.

## Proposed stack

| Layer                       | Choice                                                                                                                                 | Reason                                                                                                                                                                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language                    | TypeScript on Node.js 24 LTS                                                                                                           | Typed, current LTS runtime, one language across frontend and backend                                                                                                                                                                                  |
| Framework                   | Next.js 16 (App Router)                                                                                                                | Single app, single dev command, built in API routes keep the provider key server side                                                                                                                                                                 |
| Application architecture    | Monolith: one Next.js process, no separate backend service                                                                             | Only one endpoint is needed; a service split has no bottleneck to justify it yet                                                                                                                                                                      |
| Image generation provider   | fal.ai, `fal-ai/flux/schnell` model                                                                                                    | Synchronous feel through the AI SDK, fastest available tier, good enough quality for a first real generation                                                                                                                                          |
| Provider integration        | Vercel AI SDK (`ai` package) + `@ai-sdk/fal`                                                                                           | One call shape (`generateImage`) that survives a later provider swap                                                                                                                                                                                  |
| API shape                   | One Route Handler, `POST /api/generate`, called with `fetch`                                                                           | Explicit, simple to wrap in loading and error states                                                                                                                                                                                                  |
| Persistence                 | None; the browser holds the current prompt, status, and result in memory only                                                          | Matches the scope: history and save are explicitly deferred                                                                                                                                                                                           |
| Auth                        | None                                                                                                                                   | Local single user tool; no multi user concept exists yet                                                                                                                                                                                              |
| Package manager             | npm (ships with Node.js)                                                                                                               | One fewer tool to install while learning the workflow                                                                                                                                                                                                 |
| Hosting                     | None; local dev only (`npm run dev`)                                                                                                   | Deployment is explicitly out of scope for V1                                                                                                                                                                                                          |
| Observability               | Console logging (`console.error` on failure) plus an error state shown in the UI                                                       | No one else reads logs on a local single user tool                                                                                                                                                                                                    |
| Secrets                     | `FAL_KEY` in `.env.local`, gitignored                                                                                                  | Standard Next.js convention; never bundled into client code                                                                                                                                                                                           |
| React version               | React 19 (Next.js 16's bundled default)                                                                                                | No reason to pin a different version; take the framework's own default                                                                                                                                                                                |
| TypeScript config           | Strict mode on (`"strict": true`), no path aliases needed at this size                                                                 | Catches null/undefined bugs early; a single small app has no aliasing to gain from                                                                                                                                                                    |
| Default image size          | Square, 1024x1024                                                                                                                      | The simplest fixed choice for V1; aspect ratio as a prompt control is explicitly deferred to the `First real generation` spec                                                                                                                         |
| `/api/generate` error shape | JSON `{ error: string }`, `400` for a missing/invalid prompt, `502` for a fal.ai failure, `200` with `{ imageUrl: string }` on success | Gives the UI's error state a status code to branch on without inventing one at build time                                                                                                                                                             |
| fal.ai call timeout         | 30 second timeout, no automatic retry                                                                                                  | `flux/schnell` targets low latency; 30s is generous headroom without hanging the UI on a stuck provider call. Retrying a generation call risks a duplicate charge for no guaranteed benefit; V1 surfaces the failure and lets the user resend instead |
| CORS                        | None configured; the API route is same origin only (UI and route share one Next.js app)                                                | Nothing outside this app calls the route in V1; explicit CORS handling is a non-issue until a second client exists                                                                                                                                    |
| Loading state               | A boolean `isGenerating` flag in the page's React state, set for the duration of the fetch                                             | The whole flow is one in flight request at a time; no need for a richer progress model                                                                                                                                                                |
| `FAL_KEY` validation        | Route handler checks `process.env.FAL_KEY` is set at request time and returns `502` with a clear message if missing                    | Fails loudly during local dev setup instead of a confusing provider error                                                                                                                                                                             |

## Consequences

**Positive**:

- Fastest path from zero to a real generated image: one app, one provider call, one endpoint.
- Swapping the image provider later (Stability, OpenAI) is a model string change under the AI SDK,
  not a rewrite of the call site.
- No infrastructure to operate locally beyond `npm install` and `npm run dev`.

**Negative / tradeoffs**:

- No persistence means a page refresh loses the current generation; acceptable for V1, revisited
  in the Data model spec.
- fal.ai's `flux/schnell` favors speed over maximum image quality; a later slice may want a higher
  quality model or provider for anything beyond a working prototype.
- The AI SDK is an extra dependency between the app and fal's API; if it is ever dropped, the call
  site needs rewriting against fal's raw REST shape.

**Neutral**:

- Coding standards and tooling (lint, format, `pre-commit`) are captured separately once the real
  project exists (`Coding standards & tooling`, this scope's next foundation item).
- The CSS and component approach is deliberately left to the `Design system & UI foundation` spec,
  not decided here.

## Follow-up

- [ ] Installed: `ai-sdk` (`vercel/ai`), `fal-models-catalog` and `fal-prompting`
      (`fal-ai-community/skills`), plus `migrate-ai-sdk-v6-to-v7` which came bundled with the `ai-sdk`
      skill. None are yet referenced in a root `AGENTS.md` (the project has none yet); `/audit` should
      add a `## Agent skills` section pointing to them once the scaffold exists.
- [x] Connect the fal.ai MCP server (`mcp.fal.ai`): done, connected by the engineer directly in
      their agent's MCP settings.
- [ ] Revisit the image provider and model choice once V1 is working end to end; `flux/schnell`
      was chosen for speed, not final visual quality.

## References

**Project sources** (verifiable, in this repo):

- `docs/scope/scope.md`, the V1 boundary and the "Open product decisions" note that the provider
  and API shape resolve here.

**Practices & standards**:

- Keep the provider API key server side, never shipped to the client (basis: standard secrets
  handling for any third party API key in a web app).
- Monolith first: no service split without a measured bottleneck (basis: monolith first
  principle for small teams and early stage products).

**Links** (web verified during the Stage (c) landscape check):

- OpenAI Images API guide: <https://developers.openai.com/api/docs/guides/image-generation>
- OpenAI pricing: <https://developers.openai.com/api/docs/pricing>
- Stability AI pricing: <https://platform.stability.ai/pricing>
- Stability AI API reference: <https://platform.stability.ai/docs/api-reference/>
- Replicate official models: <https://replicate.com/docs/topics/models/official-models>
- Replicate Flux pricing: <https://replicate.com/black-forest-labs/flux-pro#pricing>
- Google Imagen docs: <https://ai.google.dev/gemini-api/docs/imagen>
- Vercel AI SDK, fal provider: <https://ai-sdk.dev/providers/ai-sdk-providers/fal>
- Vercel AI SDK, image generation: <https://ai-sdk.dev/docs/ai-sdk-core/image-generation>
- `@ai-sdk/fal` on npm: <https://www.npmjs.com/package/@ai-sdk/fal>
- Node.js releases: <https://nodejs.org/en/about/previous-releases>
