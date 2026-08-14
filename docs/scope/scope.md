# Scope: ImageGen

ImageGen is a small local single user web application for experimenting with AI image generation. V1 is the thinnest real thread: a prompt, one real provider call, and a displayed result.

**Build approach:** Tracer Bullet (a thin real thread through prompt, API, and image first, then grow).
**Workflow:** Alpha (build then `/check verify`).

_You are in charge. Every box below is a suggestion, not a gate: run any, skip any, and mark a feature `done` when you decide it is. The workflow records what you actually did, including `skipped`. The one thing it asks is that a load bearing decision be written down, a spec, not that any check be run._

## At a glance

| #   | Feature                       | Phase      | Status      |
| --- | ----------------------------- | ---------- | ----------- |
| 1   | Stack & architecture          | Foundation | in-progress |
| 2   | Coding standards & tooling    | Foundation | done        |
| 3   | Data model                    | Foundation | done        |
| 4   | Design system & UI foundation | Foundation | done        |
| 5   | First real generation         | Slice 1    | in-progress |

## Foundations

### 1. Stack & architecture · Beta

Choose the runtime, framework, language, and image generation provider and API shape for V1. Then scaffold a runnable project that the first slice can build on.

**Done when:** the stack is recorded in a spec and the empty scaffold boots locally and passes build.

**Spec:** [0001](../specs/0001-stack-and-architecture.md)

- [x] Decide the stack (spec): `/architect stack & architecture`
- [x] Scaffold from the decision: `/develop stack & architecture`

### 2. Coding standards & tooling

Capture conventions and tooling choices from the real scaffolded project, then install lint, format, and `pre-commit` enforcement.

**Done when:** root `AGENTS.md` reflects the real stack, and lint, format, and `pre-commit` run clean.

- [x] Capture conventions and tooling choices: `/audit`
- [x] Install the tooling: `/develop tooling`

### 3. Data model

Decide the data shape for a generation request and result, even if V1 only holds the current generation briefly. A clear shape keeps later history from forcing a breaking change.

**Done when:** the data shape supports the prompt, settings, result, and status without breaking later features.

**Spec:** [0002](../specs/0002-data-model.md)

- [x] Design it (spec): `/architect data model`
- [x] Build it: `/develop data model`
  - [x] Create the shared types in `lib/generation/types.ts` (AC-1, AC-2, AC-3, AC-4, AC-5)
  - [x] Add the validation helper in `lib/generation/validation.ts` (AC-1, AC-7)
  - [x] Add tests and run typecheck and tests (AC-1, AC-4, AC-5, AC-7)
- [x] Verify it: `/check verify data model`

### 4. Design system & UI foundation

Define the visual language, layout primitives, base components, and the main application shell. This gives the first slice a cohesive surface to build on.

**Done when:** `design.md` covers the visual direction, layout, spacing, and base components, and base components handle focus and keyboard.

**Spec:** [0003](../specs/0003-design-system-ui-foundation.md)

- [x] Design it (spec): `/architect design system & UI foundation`
- [x] Build it: `/develop design system & UI foundation`
  - [x] Create `design.md`, tokenized global styles, fonts, and theme persistence (AC-1, AC-2, AC-3, AC-4, AC-9)
  - [x] Add accessible ImageGen components and shell states (AC-5, AC-6, AC-7, AC-8)
  - [x] Add component tests and run local checks (AC-1, AC-5, AC-7, AC-8)
- [x] Verify it: `/check verify design system & UI foundation`
- [ ] Test it: `/test design system & UI foundation`

## Slice 1: First real generation

### 5. First real generation · Beta

The thinnest real thread: a prompt area, a call to the chosen image generation provider, and a result view with loading and error states. V1 stops at display and a simple regenerate. History, save, and variations are out.

**Done when:** a user can enter a prompt, send it to the chosen provider, and see a generated image with clear loading and error states.

**Spec:** [0004](../specs/0004-first-real-generation/index.md)
**Code:** `app/api/generate/route.ts`, `app/imagegen/`, `lib/generation/`

- [x] Design it (spec): `/architect first real generation`
- [x] Build it: `/develop first real generation`
  - [x] Install the provider SDK packages and build the validated server route (AC-2, AC-5, AC-6)
  - [x] Connect the composer, loading state, result frame, and Regenerate action to one client state flow (AC-1, AC-2, AC-3, AC-4, AC-6)
  - [x] Add validation, keyboard, accessibility, route, and mocked provider tests (AC-1, AC-5, AC-7)
- [ ] Verify it: `/check verify first real generation`
- [ ] Test it: `/test first real generation`

## Open product decisions

The following product and design decisions stay open until the named spec work:

- Which image generation provider and API shape V1 will use. Resolves in `Stack & architecture`.
- Which prompt controls the composer shows beyond a text prompt, such as aspect ratio or number of images. Resolves in `First real generation`.
- Which actions the result viewer supports in V1, such as regenerate or copy prompt. Resolves in `First real generation`.
- Whether V1 persists the current generation at all, and how it does so. Resolves in `Data model`.
- The visual direction and component primitives for the interface. Resolves in `Design system & UI foundation`.

## Deferred

Out of scope for V1, kept so the plan stays honest.

- Generation history: a list of previous prompts and results.
- Prompt refinement: using a text model to improve a rough prompt.
- Image variations, editing, or upscaling.
- Save or download image to disk.
- Multi provider support.
- Accounts, authentication, social features, public galleries, billing, or deployment.

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Status lifecycle:** `planned` means not started. `in-progress` means a spec is captured or build is underway. `done` means you decided it is complete.
