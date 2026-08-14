# ImageGen design

## Source

Approved Figma design: [ImageGen V1](https://www.figma.com/design/ufJLRsNlR5E40dfSVbHgbk/ImageGen-V1?node-id=5-49). The reference screen is `ImageGen / Empty state / Dark`.

## Character

Quiet creative canvas. The interface is dark first, calm, and deliberately spare so the prompt and generated image are the visual focus. Light mode preserves the same restrained hierarchy with warmer surfaces.

## Build mandate

Keep the shell centered around a single square result canvas and prompt workflow. Use soft charcoal or warm off white surfaces, one vivid violet action color, and generous negative space. The wordmark stays in the upper left and the theme control stays at the lower left on desktop. Never add decorative imagery, dashboards, history controls, editing controls, or extra actions.

## Component rules

Primary buttons, theme controls, and prompt chips use the control radius. The composer and result frame use the surface radius. Every interactive control has visible violet keyboard focus. The composer keeps its value after validation errors and displays its error directly below the field. Example chips fill the composer only.

## Responsive behavior

The desktop workspace is 640 pixels wide with a square result frame. At narrower widths, it fills the available inline space while the shell keeps its horizontal padding. The theme control moves into normal document flow below the workspace on small screens.

## Token source

Semantic CSS custom properties are defined in `app/globals.css`.
