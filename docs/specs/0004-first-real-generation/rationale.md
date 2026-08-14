# 0004. First real generation · rationale

## Context

ImageGen is a local, single user web application. Its first useful job is to let a user describe an image and see one generated result. The existing stack decision already selects fal.ai, the `fal-ai/flux/schnell` model, the Vercel AI SDK, a same origin `POST /api/generate` route, and a 30 second server timeout.

The accepted generation data model provides one request, one success response, one error response, and an in memory client state machine. The design foundation defines the prompt composer, result frame, Generate button, example chips, focus treatment, and inline error position. This feature must connect those decisions without adding storage, authentication, controls beyond prompt text, or more than one image.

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

## Rationale

A real route is the smallest complete tracer bullet. It exercises input validation, server only secret handling, the provider call, response handling, and UI state in one path. A mock would postpone the actual risk, while a browser provider call would violate the secret boundary established by the stack decision.

The fixed size and single image keep the interface and response shape aligned with the accepted data model. Client validation improves feedback, but route validation remains mandatory because browser input is not a trust boundary. The one attempt and user initiated retry rule avoids duplicate provider work and possible duplicate charges.
