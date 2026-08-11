# 0002. Generation data model

**Date**: 2026-08-11
**Status**: In Progress

## Summary

ImageGen's data shape is a small set of TypeScript types for the generation request, the server response, the client side state machine, and the result record. V1 keeps no database and no LocalStorage; the current generation lives only in React state. The shape still carries a stable id and a timestamp so a later history list can reuse the same types without a breaking change.

## Context

ImageGen is the thinnest real thread: a prompt, one provider call, one image. The scope says the data model must support the prompt, settings, result, and status without breaking later features. The stack spec already decided there is no database, no auth, and one `POST /api/generate` route that calls fal.ai through the Vercel AI SDK. The data model therefore does not introduce storage; it names the types that the route, the UI, and the client side state will share.

The main force is forward compatibility. A later slice will likely add a history list. If the result record already has an id and a createdAt, and the request already carries its options, the history list can display and reload past generations without a type migration. The second force is minimalism: V1 does not store errors as records, does not persist across refresh, and exposes only the image size as a prompt control beyond the text itself. Those choices are explicit product limits, not technical gaps.

## Requirements

**User stories**:

- As a developer, I want shared types for the generation request, response, state, and result so the frontend and backend agree on shape.
- As a future maintainer, I want the result record to carry an id and a timestamp so a history feature can reuse the same type.

**Acceptance criteria**:

- **AC-1**: The request type requires a not empty, trimmed `prompt` and accepts an optional `options` object with an optional `size` string.
- **AC-2**: The success response type includes `imageUrl`, `id`, `createdAt`, and the actual `options` used, echoing the server applied default when the client omitted the size.
- **AC-3**: The error response type is `{ error: string }` with a user facing message, and is used for `400` and `502` responses.
- **AC-4**: The client state is a discriminated union with `Idle`, `Loading`, `Success`, and `Error` states.
- **AC-5**: The result record type includes `id`, `prompt`, `options`, `status`, `imageUrl`, and `createdAt`, and can be extended to a history item later.
- **AC-6**: No persistence layer is introduced; the data lives in React state only.
- **AC-7**: V1 allows only `1024x1024` as a size. The server applies this default when the client does not send a size, and rejects any other value.

## Options considered

### Option 1: Inline types at the route and page

Define the request and response shapes directly in the route handler and the page, with no shared file.

**Pros**:

- No extra files; the smallest change for V1.
- Easy to change in one place.

**Cons**:

- Duplication between frontend and backend; a change in one place silently breaks the other.
- No natural place for the client state machine or future history types.

### Option 2: Shared TypeScript types in a feature folder

Create `lib/generation/types.ts` with all the shared types, and import them from the route handler, the page, and tests.

**Pros**:

- One source of truth for the request, response, result, and state.
- The client and server share the same compile time checks.
- Easy to extend for history later.

**Cons**:

- One more file to create and maintain.
- Needs discipline to keep it free of runtime code.

### Option 3: Shared types plus a runtime validation library

Use Zod (or another runtime validator) to validate the request at the API boundary and to infer the TypeScript types.

**Pros**:

- Runtime validation and compile time types from one source.
- Stronger guarantees for the API input.

**Cons**:

- Adds a dependency and more code for a single endpoint.
- The project has no validation library installed and the stack spec did not require one.

## Decision

**Chosen option**: Option 2: Shared TypeScript types in a feature folder

The shared types live in `lib/generation/types.ts` and are imported by the route handler, the page, and any tests. V1 uses pure TypeScript types; runtime validation is a simple `typeof` and length check in the route handler. This gives one source of truth without adding a dependency.

## Rationale

The project is small and the endpoint is one, but the cost of diverging request and response types between client and server is real. Shared types prevent that for the price of one file. V1 does not need runtime validation beyond a simple prompt check, so Zod is extra weight now; it can be added when the request grows more controls or when the API is opened to other clients. The result record carries `id` and `createdAt` even though V1 does not use them, because adding them later would change the shape of stored client state and make a history migration awkward. The state machine is a discriminated union so the UI cannot be both loading and showing a result at the same time, which removes a class of invalid states.

## Feature design

**Data model sketch**:

| Type                        | Fields                        | Required?     | Notes                                                                         |
| --------------------------- | ----------------------------- | ------------- | ----------------------------------------------------------------------------- |
| `GenerationRequest`         | `prompt: string`              | yes           | trimmed, not empty                                                            |
|                             | `options?: { size?: string }` | no            | V1 supports image size only; default `1024x1024`, server rejects other values |
| `GenerationSuccessResponse` | `imageUrl: string`            | yes           | from the provider                                                             |
|                             | `id: string`                  | yes           | generated by the server with `crypto.randomUUID()`, stable for future history |
|                             | `createdAt: string`           | yes           | ISO 8601 timestamp with millisecond precision                                 |
|                             | `options: { size: string }`   | yes           | actual size used, `1024x1024` in V1                                           |
| `GenerationErrorResponse`   | `error: string`               | yes           | human readable message                                                        |
| `GenerationResult`          | `id: string`                  | yes           | generated by the server with `crypto.randomUUID()`, stable for future history |
|                             | `prompt: string`              | yes           | echo of the request                                                           |
|                             | `options: { size: string }`   | yes           | actual size used, `1024x1024` in V1                                           |
|                             | `status: "success"`           | yes           | success only in V1                                                            |
|                             | `imageUrl: string`            | yes           | from the provider                                                             |
|                             | `createdAt: string`           | yes           | ISO 8601 timestamp with millisecond precision                                 |
| `GenerationState`           | union variant                 | one at a time | see State transitions                                                         |

**State transitions**:

- `Idle` → `Loading` on submit
- `Loading` → `Success` on `200`
- `Loading` → `Error` on `400` or `502`
- `Success` → `Loading` on regenerate
- `Error` → `Loading` on regenerate

**API surface**:

| Endpoint        | Method | Key inputs          | Key outputs                 | Auth | Key errors                                   |
| --------------- | ------ | ------------------- | --------------------------- | ---- | -------------------------------------------- |
| `/api/generate` | `POST` | `GenerationRequest` | `GenerationSuccessResponse` | none | `400` invalid prompt, `502` provider failure |

**Value sourcing**:

| Action           | Value produced / displayed              | Source                                                 |
| ---------------- | --------------------------------------- | ------------------------------------------------------ |
| Submit prompt    | `Loading` state with prompt and options | user input                                             |
| Validate request | `400` or `502` error                    | request fields and env vars                            |
| Call provider    | `imageUrl`                              | fal.ai response                                        |
| Build response   | `id`, `createdAt`, options echo         | server generated values and the server applied options |

**Key invariants**:

- A `GenerationRequest` must have a `prompt` that is a string and not empty after trimming.
- `GenerationState` can only be in one variant at a time.
- `GenerationResult` always has `status: "success"` in V1; error states live only in the `Error` client state and the API error response.

**Security model**:

- The data is local to the browser and the server route. No auth, no multi user scoping.
- The `FAL_KEY` secret is never sent to the client.
- Error messages are user facing strings.

**Configuration required**:

- `FAL_KEY` is already required by the stack spec; the data model does not add new env vars.

**Critical test scenarios**:

- Happy path: a valid prompt becomes a `Loading` state, then a `Success` state with a `GenerationResult`, verifies **AC-1**, **AC-2**, **AC-4**
- Invalid prompt: an empty prompt becomes an `Error` state, verifies **AC-1**, **AC-4**
- Provider timeout: a stalled call becomes an `Error` state after the 30 second timeout, verifies **AC-3**, **AC-4**
- Type check: `GenerationResult` and `GenerationRequest` compile without `any`, verifies **AC-1**, **AC-5**

## Build plan

1. Create `lib/generation/types.ts` with `GenerationRequest`, `GenerationSuccessResponse`, `GenerationErrorResponse`, `GenerationResult`, and `GenerationState`, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**
2. Create `lib/generation/validation.ts` with `validateGenerationRequest` that trims and checks the prompt, applies the default size, and rejects any other size, satisfies **AC-1**, **AC-7**
3. Add `test/generation/types.test.ts` and `test/generation/validation.test.ts`, satisfies **AC-1**, **AC-4**, **AC-5**, **AC-7**
4. Run `npm run typecheck` and `npm test` to verify the new types and validation, satisfies **AC-1**, **AC-4**, **AC-5**

## Consequences

**Positive**:

- Shared types keep the client and server in sync.
- The result record is ready for a future history list.
- The state machine removes invalid UI states.

**Negative / tradeoffs**:

- `id` and `createdAt` are not used by V1; they are speculative fields.
- V1 does not persist errors, so a history feature would need to add error records later.
- Shared types add one file to maintain.

**Neutral**:

- The default size and error status codes were already decided in the stack spec; this spec builds on them.

## Follow-up

- [ ] The First real generation spec will decide how the UI exposes size and whether to add more controls.
- [ ] When history is added, decide whether to store error records and how to display them.
- [ ] Consider Zod or a similar validator if the request grows more fields.
