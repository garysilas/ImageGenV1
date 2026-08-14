# Verify: first real generation · spec 0004 · updated 2026-08-14

_Steps derived from spec 0004 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## UI / manual

- [ ] Type a prompt → the count shows `current/1000` and typing stops at the native 1000 character maximum → AC-1
- [ ] Press Enter alone in the composer → a new line is added and no request is sent → AC-1
- [ ] Press Command Enter or Control Enter with a valid multiline prompt → the request is sent and the composer locks → AC-1, AC-7
- [ ] Click Generate with an empty prompt → `Please enter a prompt to generate an image.` shows inline, no request is sent, and editing the prompt clears the error → AC-5
- [ ] Submit a prompt longer than 1000 characters (set programmatically) → `Prompt must be 1000 characters or fewer.` shows inline, no request is sent → AC-5
- [ ] Click Generate with a valid prompt → composer, example chips, and Generate are disabled and the result frame shows its loading state → AC-3
- [ ] A successful result → the image shows with alternative text `Generated image: <prompt>` (prompt truncated at 200 characters) and Regenerate is the only result action → AC-4, AC-7
- [ ] Click Regenerate → the earlier image is immediately replaced by the loading state, the preserved trimmed prompt is resent, and the new image replaces it on success → AC-3, AC-4
- [ ] Run without `FAL_KEY` set → Generate shows `Image generation is not configured. Set FAL_KEY and try again.` → AC-6
- [ ] Force a provider or network failure → the prompt is preserved, the result frame returns to empty, and `Generation failed. Please try again.` shows → AC-6
- [ ] Run one real generation with `FAL_KEY` configured → one provider image appears in the result frame → AC-2

## Commands

- [ ] `npm run typecheck && npm run lint && npm run format:check` → all pass → AC-1 through AC-7
- [ ] `npx vitest run` → all unit and component tests pass (route, validation, shell flow) → AC-1 through AC-7
- [ ] `npx playwright test` → all e2e tests pass against a mocked route → AC-1, AC-3, AC-4, AC-5, AC-6
- [ ] `curl -X POST http://localhost:3000/api/generate -H 'Content-Type: application/json' -d '{"prompt":"a red apple"}'` (dev server running, `FAL_KEY` set) → `200` with `imageUrl`, `id`, `createdAt`, and `options.size` of `1024x1024` → AC-2
- [ ] Same curl with malformed JSON, an empty prompt, a 1001 character prompt, or another size → `400` with a JSON `error` message → AC-5
- [ ] Same curl without `FAL_KEY` → `502` with the setup message → AC-6

## Acceptance-criteria coverage

- AC-1 covered by UI steps 1, 2, 3 and the test commands
- AC-2 covered by UI step 11 and the curl commands
- AC-3 covered by UI steps 6 and 8 and the e2e command
- AC-4 covered by UI steps 7 and 8
- AC-5 covered by UI steps 4 and 5 and the 400 curl command
- AC-6 covered by UI steps 9 and 10 and the 502 curl command
- AC-7 covered by UI steps 3 and 7 and the test commands
