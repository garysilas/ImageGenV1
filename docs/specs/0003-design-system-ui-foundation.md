# 0003. Design system and UI foundation

**Date**: 2026-08-13
**Status**: Proposed

## Summary

ImageGen will use a quiet creative canvas. The interface stays visually restrained so the prompt and generated image carry the attention. The first build adds a dark first theme, a light theme, a small set of reusable controls, and a centered empty state screen based on the approved Figma file.

## Context

ImageGen V1 is a local single user web application with one core job: turn a text prompt into one image. The interface must make that first action clear without suggesting V1 supports history, editing, accounts, or extra image controls.

The user works mainly at night, so dark mode is the default visual priority. Light mode must still be a real supported theme. The design must remain small enough for a tracer bullet build, while defining reusable tokens and controls so the first real generation slice does not invent a new look.

The starter screen has no product design system. The new Figma file is therefore the visual source of truth, and the repository needs a compact `design.md` that records the implementation contract.

## Requirements

**User stories**:

- As a user, I want a calm dark workspace so I can write prompts and review images comfortably at night.
- As a user, I want a light mode option so the application works in my preferred environment.
- As a developer, I want named design tokens and reusable UI components so the first generation flow stays visually consistent.

**Acceptance criteria**:

- **AC-1**: The application supports Dark and Light themes. It uses the operating system preference on the first visit, presents a manual theme control, and remembers a later manual choice locally.
- **AC-2**: Dark mode uses soft charcoal surfaces, light primary text, muted secondary text, and `#655EED` for the primary action and visible keyboard focus.
- **AC-3**: Light mode uses a warm off white canvas, white surfaces, dark text, and the same violet accent with accessible contrast.
- **AC-4**: Sansation is the primary display and UI font. DM Sans is the fallback when Sansation cannot load.
- **AC-5**: The app has reusable primary button, theme toggle, prompt composer, example prompt chip, and result frame components. Buttons, controls, and chips use an 8 pixel radius. The prompt composer and result frame use a 16 pixel radius.
- **AC-6**: The empty desktop state has an ImageGen wordmark at the upper left, a lower left theme toggle, and a centered 640 pixel content column containing the empty result frame, prompt composer, Generate button, and two example prompt chips.
- **AC-7**: The result frame, prompt composer, and primary button visibly cover empty, loading or focused, and error or disabled states as applicable. An error remains directly below the composer and preserves the prompt for retry.
- **AC-8**: Components use semantic HTML controls, visible focus styling, native keyboard behavior, and text and color contrast that meet WCAG AA.
- **AC-9**: `design.md` records the final visual direction, token values, component rules, state rules, and Figma source for later implementation work.

## Options considered

### Option 1: Adapt the Next.js starter styles

Keep the existing starter page CSS and add the prompt UI directly to it.

**Pros**:

- Small initial code change.

**Cons**:

- The starter styles do not express the product direction.
- Future screens would repeat ad hoc choices.

### Option 2: Build a small custom foundation

Create only the tokens and components required for ImageGen V1, with Figma as the visual source.

**Pros**:

- Fits the small V1 scope.
- Gives the first generation slice a coherent and reusable surface.

**Cons**:

- Requires a short foundation pass before the provider flow is built.

### Option 3: Import a large component system

Adopt a broad external component library and adapt its visual language.

**Pros**:

- Many controls are available immediately.

**Cons**:

- Adds visual and code complexity for controls V1 does not need.
- Risks making ImageGen look like a generic dashboard.

## Decision

**Chosen option**: Option 2: Build a small custom foundation

The implementation uses the approved ImageGen Figma file as the visual source and creates a small local component set and CSS token system. It does not introduce a general component library.

## Rationale

The product needs a recognizable visual language, but it does not need a large design system. A focused foundation supports the real first generation path while keeping the tracer bullet small. Dark first surfaces address the primary use case, and the light theme shares the same semantic tokens rather than becoming a second independent design.

## Feature design

**Design source**:

- Figma file: [ImageGen V1](https://www.figma.com/design/ufJLRsNlR5E40dfSVbHgbk)
- Mobbin references: Krea AI empty and result views, Google Gemini canvas composition, and Luma AI result composition.
- The Figma Components page contains the approved primary button, theme toggle, prompt composer, example prompt chip, and result frame.
- The Figma Screens page contains `ImageGen / Empty state / Dark`.

**Token contract**:

| Group   | Token          | Light value                         | Dark value | Use                              |
| ------- | -------------- | ----------------------------------- | ---------- | -------------------------------- |
| Surface | canvas         | `#F8F6F2`                           | `#171717`  | application background           |
| Surface | surface        | `#FFFFFF`                           | `#242424`  | controls and result frame        |
| Surface | raised         | `#F0EDE7`                           | `#2D2D2D`  | disabled and loading surfaces    |
| Text    | primary        | `#201F22`                           | `#F5F3F8`  | headings and control labels      |
| Text    | muted          | `#67636B`                           | `#B7B2BC`  | helper copy and counts           |
| Border  | default        | `#DED9E2`                           | `#3A373F`  | control and frame borders        |
| Action  | primary        | `#655EED`                           | `#655EED`  | Generate, focus, selected switch |
| Action  | hover          | `#7B75F2`                           | `#7B75F2`  | pointer hover                    |
| Status  | error          | `#E15858`                           | `#E15858`  | invalid prompt text and border   |
| Layout  | spacing        | 4, 8, 12, 16, 24, 32, 48, 64 pixels | same       | gaps and padding                 |
| Layout  | control radius | 8 pixels                            | 8 pixels   | buttons, toggle, and chips       |
| Layout  | surface radius | 16 pixels                           | 16 pixels  | composer and result frame        |
| Type    | primary        | Sansation                           | Sansation  | all UI text                      |
| Type    | fallback       | DM Sans                             | DM Sans    | font loading fallback            |

**Component contract**:

| Component           | States                    | Rules                                                                                                       |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Primary button      | Ready, Hover, Disabled    | 48 pixel height, 8 pixel radius, one primary action per screen, label centered                              |
| Theme toggle        | Dark, Light               | lower left in the shell, a native button with an accessible pressed state                                   |
| Prompt composer     | Default, Focused, Error   | 16 pixel radius, label, text area, helper text, character count, preserved text on error                    |
| Example prompt chip | Default, Hover            | fills the composer only, never submits automatically                                                        |
| Result frame        | Empty, Loading, Generated | 640 pixel square desktop canvas, 16 pixel radius, loading placeholder, provider image as the generated fill |

**State transitions**:

- Theme: system preference on first visit → locally stored manual Dark or Light choice after toggle
- Prompt composer: Default → Focused on focus, Focused → Error after an invalid Generate attempt, Error → Focused when the user edits the prompt
- Result frame: Empty → Loading after a valid generation request, Loading → Generated on success, Loading → Empty with composer error on failure

**API surface**:

| Surface         | Inputs                               | Outputs                             | Source                                       |
| --------------- | ------------------------------------ | ----------------------------------- | -------------------------------------------- |
| Theme control   | system preference, user click        | selected theme                      | browser preference and local browser storage |
| Prompt composer | prompt text, focus state, error text | visual state and submitted text     | React state and generation validation        |
| Result frame    | generation state, image URL          | empty, loading, or generated canvas | `GenerationState` from spec 0002             |

**Value sourcing**:

| Action              | Value produced or displayed      | Source                                                      |
| ------------------- | -------------------------------- | ----------------------------------------------------------- |
| Load theme          | initial theme                    | browser `prefers-color-scheme` when no saved choice exists  |
| Change theme        | saved theme                      | explicit user toggle choice in local browser storage        |
| Render token        | theme specific color and spacing | CSS custom properties defined from this spec                |
| Show prompt error   | error text and error style       | generation validation and API error response from spec 0002 |
| Show result state   | empty, loading, or image canvas  | `GenerationState` from spec 0002                            |
| Fill example prompt | prompt text without submission   | static chip text defined by the UI component                |

**Key invariants**:

- The active theme is applied through semantic CSS custom properties. Components do not carry duplicated theme colors.
- The user theme preference is the only persistent UI setting. Generation data remains in memory only, as decided in spec 0002.
- Generated images are the main visual content. The interface does not use decorative imagery that competes with them.
- Example prompt chips must not invoke generation.
- A primary button variant is always 48 pixels high with an 8 pixel radius.
- Focus state is not color alone. The focused control has a visible violet ring or outline.

**Security model**:

- The design foundation holds no credentials or sensitive records.
- Local browser storage may contain only the selected theme value.
- Prompt and generation data follow the existing memory only model in spec 0002.

**Configuration required**:

None. This feature adds no environment variables or external credentials.

**Critical test scenarios**:

- Theme: first visit follows the operating system preference, then a manual toggle persists through reload, verifies **AC-1**.
- Contrast: dark and light token combinations meet WCAG AA for text, focus, and controls, verifies **AC-2**, **AC-3**, **AC-8**.
- Font fallback: a failed Sansation load renders UI text in DM Sans without layout failure, verifies **AC-4**.
- Interaction: keyboard users can focus and activate the theme control, prompt, example chip, and Generate button, verifies **AC-5**, **AC-8**.
- Empty state: the desktop shell presents the required components in the approved positions, verifies **AC-6**.
- Error: an invalid generation leaves the prompt text available and renders the inline composer error, verifies **AC-7**.

## Build plan

1. Create root `design.md` from this token and component contract, and add semantic CSS custom properties for Light and Dark modes in `app/globals.css`, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-9**.
2. Create `app/imagegen/` and implement the accessible primary button, theme toggle, prompt composer, example prompt chip, and result frame components with their required visual states, satisfies **AC-5**, **AC-7**, **AC-8**.
3. Replace the starter page with the empty ImageGen shell, using the approved wordmark, centered 640 pixel workspace, two distinct example chips, and lower left theme toggle, satisfies **AC-6**.
4. Connect the components to the `GenerationState` types and validation result from spec 0002 without adding a provider call or persistence in this foundation task, satisfies **AC-7**.
5. Add component and integration tests for theme persistence, keyboard behavior, visible focus, state rendering, and text contrast, then run formatting, lint, type check, and tests, satisfies **AC-1**, **AC-5**, **AC-7**, **AC-8**.

## Consequences

**Positive**:

- The first generation slice can reuse a defined visual and interaction contract.
- Dark mode directly supports the primary usage environment.
- The Figma file and `design.md` make later revisions traceable.

**Negative / tradeoffs**:

- The foundation adds components before a real provider call is shown.
- The empty desktop screen may scroll on smaller laptop viewports to preserve the 640 pixel image canvas.
- Theme preference adds one small local browser storage behavior.

**Neutral**:

- The result frame remains a visual component until the First real generation slice supplies image URLs.
- History, editing, download, extra prompt controls, and account UI remain out of scope.

## Follow-up

- [ ] The First real generation spec must decide the exact Generate action behavior and the generated result actions.
- [ ] Add the light mode empty state proof frame in Figma when the first implementation is ready for visual comparison.
- [ ] Use the Figma components as the source for later loading, success, and error screen frames.
