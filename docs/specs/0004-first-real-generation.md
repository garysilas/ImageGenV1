# 0004. First real generation

**Date**: 2026-08-13
**Status**: In Progress

## Summary

ImageGen will turn one text prompt into one real image through its existing Next.js route and fal.ai provider. The page will validate the prompt before sending it, lock the composer while the request runs, then show the returned image or a clear error. This is the first complete path from user input to provider result, with no history, storage, editing, or extra image controls.

## Context

ImageGen is a local, single user web application. Its first useful job is to let a user describe an image and see one generated result. The existing stack decision already selects fal.ai, the `fal-ai/flux/schnell` model, the Vercel AI SDK, a same origin `POST /api/generate` route, and a 30 second server timeout.

The accepted generation data model provides one request, one success response, one error response, and an in memory client state machine. The design foundation defines the prompt composer, result frame, Generate button, example chips, focus treatment, and inline error position. This feature must connect those decisions without adding storage, authentication, controls beyond prompt text, or more than one image.

## Requirements

**User stories**:

- As a user, I want to submit a text prompt and see one generated image so I can experiment with image creation.
- As a user, I want clear loading and error feedback so I know whether a request is running and how to retry it.
- As a keyboard user, I want to submit from the composer without losing the ability to write a multiline prompt.

**Acceptance criteria**:

- **AC-1**: The composer accepts prompt text only, uses a native 1000 character maximum, displays a `current/1000` character count, and submits with the Generate button, Command Enter, or Control Enter. Enter alone creates a new line.
- **AC-2**: A valid prompt is sent as one `POST /api/generate` request with JSON `{ "prompt": "<trimmed prompt>" }`. The route calls the selected fal.ai model through the Vercel AI SDK and returns exactly one image in the accepted success response shape.
- **AC-3**: While a request is active, the composer, example chips, and Generate action are disabled. The result frame shows its established loading state. Regeneration immediately replaces the earlier image with that loading state, then with the new image on success.
- **AC-4**: A successful result shows the image and offers Regenerate only. Regenerate resends the preserved, trimmed prompt with the fixed server applied image size.
- **AC-5**: Empty and overlong prompts are rejected in the browser only on submission, before a request. The route repeats validation and returns `400` JSON errors for malformed or invalid input. Editing after an error clears the visible error and enables another submission.
- **AC-6**: A provider failure, server timeout, malformed route response, or browser network failure preserves the prompt, returns the result frame to empty, and shows `Generation failed. Please try again.` A missing `FAL_KEY` instead shows `Image generation is not configured. Set FAL_KEY and try again.` The route returns `502` JSON errors for configuration and provider failures.
- **AC-7**: The generation flow uses semantic controls, visible focus, disabled semantics, an announced inline error, and generated image alternative text in the form `Generated image: <prompt>`, truncated at 200 characters.

## Options considered

### Option 1: A real route backed generation flow

Use the existing route shape, shared validation, and Vercel AI SDK provider integration. The browser submits to the same origin route and only the route reads `FAL_KEY`.

**Pros**:

- Proves the actual product path rather than a visual approximation.
- Keeps the provider secret out of browser code.

**Cons**:

- Requires local fal.ai setup before the happy path can run.

### Option 2: A client side mocked generation flow

Connect the composer to a fixed local image while leaving the route and provider for later.

**Pros**:

- The interface can be demonstrated without a provider account.

**Cons**:

- Does not prove the central prompt to image path or its real failure behavior.

### Option 3: Browser direct calls to fal.ai

Call fal.ai directly from the browser and omit the application route.

**Pros**:

- Removes one application request hop.

**Cons**:

- Exposes the provider key and bypasses the agreed validation and error boundary.

## Decision

**Chosen option**: Option 1: A real route backed generation flow

The browser will call `POST /api/generate`. The route validates the request, checks `FAL_KEY`, calls `fal-ai/flux/schnell` through the Vercel AI SDK, and returns one image or a JSON error. The existing composer and result frame will render the accepted `GenerationState` union.

**Implementation skills**: `ai-sdk` (`vercel/ai`, `.claude/skills/ai-sdk/`) · `fal-prompting` (`fal-ai-community/skills`, `.claude/skills/fal-prompting/`) · `vitest` (`antfu/skills`, `.agents/skills/vitest/`)

## Rationale

A real route is the smallest complete tracer bullet. It exercises input validation, server only secret handling, the provider call, response handling, and UI state in one path. A mock would postpone the actual risk, while a browser provider call would violate the secret boundary established by the stack decision.

The fixed size and single image keep the interface and response shape aligned with the accepted data model. Client validation improves feedback, but route validation remains mandatory because browser input is not a trust boundary. The one attempt and user initiated retry rule avoids duplicate provider work and possible duplicate charges.

## Feature design

**Data model sketch**:

| Item                        | Required fields and rules                                                                     | Storage and relationship                                              |
| --------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `GenerationRequest`         | `prompt` is a trimmed string with 1 through 1000 characters. `options` is omitted by this UI. | Browser sends JSON with only `prompt` to the route. No stored record. |
| `GenerationSuccessResponse` | `imageUrl`, `id`, `createdAt`, and fixed `options.size`.                                      | Route response becomes one `GenerationResult` in React state.         |
| `GenerationErrorResponse`   | User facing `error` string.                                                                   | Route or browser error becomes the error client state.                |
| `GenerationState`           | `idle`, `loading`, `success`, or `error`.                                                     | Exactly one state exists at a time.                                   |

There are no database entities, foreign keys, unique constraints, or persisted generation records. Theme preference remains the separate, existing local browser setting.

**State transitions**:

- `idle` becomes `loading` after a valid Generate action.
- `loading` becomes `success` when the route returns one valid success response.
- `loading` becomes `error` when the route, provider, timeout, network, or response parsing fails.
- `success` becomes `loading` when Regenerate is used. The result frame immediately replaces the earlier image with its existing loading state.
- `error` becomes `idle` when the user edits the prompt, then becomes `loading` after another valid Generate action. Validation errors first appear only after a Generate action.
- Any `loading` state keeps the composer, chips, and Generate action disabled until it resolves.

**API surface**:

| Endpoint        | Method | Key inputs                                              | Key outputs                                | Auth                                | Key errors                                                           |
| --------------- | ------ | ------------------------------------------------------- | ------------------------------------------ | ----------------------------------- | -------------------------------------------------------------------- |
| `/api/generate` | `POST` | JSON `prompt: string` required, no options from this UI | `200` with one `GenerationSuccessResponse` | none, same origin local application | `400` invalid input, `502` missing key, timeout, or provider failure |

**Value sourcing**:

| Action                 | Value produced or displayed                                                                                  | Source                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Type prompt            | prompt text and `current/1000` count                                                                         | composer value, its string length, and the native 1000 character maximum             |
| Validate in browser    | trimmed prompt, `Please enter a prompt to generate an image.`, or `Prompt must be 1000 characters or fewer.` | composer value and shared validation rules after a Generate action                   |
| Submit                 | JSON `{ "prompt": "<trimmed prompt>" }` and loading state                                                    | valid trimmed prompt and the Generate button, Command Enter, or Control Enter action |
| Validate in route      | applied fixed size and `400` error                                                                           | `validateGenerationRequest` and `DEFAULT_IMAGE_SIZE` from spec 0002                  |
| Call provider          | one image URL                                                                                                | first and only image returned by `fal-ai/flux/schnell` through the Vercel AI SDK     |
| Build success response | id, creation time, applied options                                                                           | `crypto.randomUUID()`, current ISO time, and server applied size                     |
| Render result          | image, `Generated image: <prompt>` alternative text truncated at 200 characters, Regenerate action           | `GenerationState.result` and its preserved prompt                                    |
| Render failure         | the setup message or `Generation failed. Please try again.`                                                  | route error text, browser request failure, or response parsing failure               |
| Clear error            | enabled composer with retained text                                                                          | next user edit after an error state                                                  |

**Key invariants**:

- The only UI control beyond prompt text is Regenerate after success. There is no aspect ratio, image count, copy prompt, save, download, history, or editing action.
- Every request has one active browser submission. The UI does not send a competing request while loading.
- The server applies `1024x1024` when the browser omits options and rejects any other requested size.
- The server returns one image only, even if a provider response offers more.
- A provider call gets one 30 second attempt. It has no automatic retry.
- The browser never receives `FAL_KEY` or raw provider error details.

**Security model**:

- This local, same origin application has no accounts, roles, or external API clients in V1.
- The route is the only code that reads `FAL_KEY`. The browser sends prompts to the route, which necessarily forwards them to fal.ai for generation.
- Do not log prompt text, provider credentials, or raw provider error payloads. Log only safe server failure context through `console.error`.
- No request rate limit is added because the route is local only and not deployed. Deployment or public access requires a separate rate limit and abuse prevention decision before exposure.

**Configuration required**:

- `FAL_KEY`: existing server only fal.ai credential, required by the route. If it is absent, return a `502` error that explains the local setup requirement.

**Critical test scenarios**:

- Happy path: a valid prompt submitted through the button produces one mocked provider image and a successful result frame, verifies **AC-1**, **AC-2**, **AC-3**, **AC-4**.
- Keyboard path: Command Enter or Control Enter submits a valid multiline prompt, while Enter alone creates a new line, verifies **AC-1**, **AC-7**.
- Client validation: empty and 1001 character prompts do not issue a fetch request, show an inline error, and clear it when edited, verifies **AC-1**, **AC-5**.
- Route validation: malformed JSON and invalid prompt data return the accepted `400` error response, verifies **AC-5**.
- Provider failure: a provider rejection or 30 second timeout returns `502`, preserves the prompt, clears the result frame, and renders the plain retry message, verifies **AC-6**.
- Configuration failure: an absent `FAL_KEY` returns the local setup message without calling the provider, verifies **AC-6**.
- Accessibility: disabled controls expose native disabled semantics, errors are announced, and the generated image uses prompt derived alternative text, verifies **AC-7**.

## Build plan

1. Install the selected `ai` and `@ai-sdk/fal` packages through npm, then verify the exact installed APIs and `fal-ai/flux/schnell` model call against their version matched package documentation. Add local `FAL_KEY` setup guidance without committing the value, satisfies **AC-2**, **AC-6**.
2. Build the thin server path in `app/api/generate/route.ts`: parse JSON, reuse request validation with the 1000 character rule, enforce `FAL_KEY`, call the provider with a 30 second timeout, and return typed `200`, `400`, and `502` JSON responses, satisfies **AC-2**, **AC-5**, **AC-6**.
3. Connect the existing design foundation composer, chips, Generate button, and result frame to one client side `GenerationState`. Send the valid prompt to the route, render loading, success, and empty error states, and replace an earlier success on regeneration, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-6**.
4. Add the client side maximum length check, keyboard submission behavior, error clearing, live error announcement, disabled semantics, and prompt based image alternative text, satisfies **AC-1**, **AC-5**, **AC-7**.
5. Add route, component, and end to end flow tests with the provider mocked. Run formatting, lint, type checking, tests, and a local manual generation with a configured `FAL_KEY`, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**.

## Consequences

**Positive**:

- The application will prove its full product path with a real provider response.
- A single route gives the browser one clear validation, error, and secret boundary.
- The small request and result shape remains ready for a later history feature.

**Negative / tradeoffs**:

- Local use requires a fal.ai account and configured `FAL_KEY`.
- A provider or network failure means the user must explicitly try again.
- Regenerating replaces the only visible image, so users cannot compare results in V1.

**Neutral**:

- This feature depends on the unbuilt design foundation from spec 0003. That foundation must supply the named components before this flow can be connected.
- The route is deliberately not ready for public internet use. Authentication, rate limiting, persistence, and deployment remain separate decisions.

## Follow-up

- [ ] Before public deployment, design authentication, rate limiting, usage limits, and abuse prevention for the generation route.
- [ ] Decide image history and storage before adding a saved result or comparison interface.
