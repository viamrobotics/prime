# @viamrobotics/prime-controls

## 0.14.2
### Patch Changes

- 9b8012d: A focused `NumberField` holds its number when `value` changes from outside, so a live value no longer drops the selection before the first key. It shows the latest `value` again on blur. `Point` and the `Slider` readout do the same.

## 0.14.1
### Patch Changes

- Updated dependencies [2b6f4f1]
- Updated dependencies [2b6f4f1]
  - @viamrobotics/prime-ui@0.12.0

## 0.14.0
### Minor Changes

- 44d8f9a: Export `HintButton`, the info button and tooltip behind every `hint` prop, for controls this package does not draw.
- 44d8f9a: A `NumberField` action takes `text`, drawn beside its icon, and `longestText`, which holds the button's width while the text changes. `Point`'s `resolveAction` takes both too.
- 44d8f9a: `Point` takes a `wrapField` snippet that wraps one axis field, such as in a tooltip that shows a message about that axis.
- 44d8f9a: `TextField` takes a `suffix`, a short text such as a unit, drawn inside its right edge and part of its accessible description.

### Patch Changes

- 44d8f9a: A `NumberField` keeps its width when the stepper arrows show, so a `Slider` track and a `Point` row do not move on hover or focus.
- Updated dependencies [44d8f9a]
- Updated dependencies [44d8f9a]
- Updated dependencies [44d8f9a]
  - @viamrobotics/tailwind-config@1.17.0
  - @viamrobotics/prime-ui@0.11.0

## 0.13.0
### Minor Changes

- 5e1999e: `Point` takes `stacking="manual"` and `axesClass`, so a consumer sets the width where its axes stack.

## 0.12.0
### Minor Changes

- d4a14cf: Rename the `Point` prop `action` to `resolveAction`.

### Patch Changes

- d4a14cf: Bindable props no longer throw when a consumer binds state that starts undefined.
- d4a14cf: NumberField and Point axes no longer clip a six-digit value on Linux.
- Updated dependencies [a72c5b4]
- Updated dependencies [d4a14cf]
- Updated dependencies [d4a14cf]
  - @viamrobotics/prime-ui@0.10.0
  - @viamrobotics/tailwind-config@1.16.0

## 0.11.1
### Patch Changes

- ed3b2c4: Stack `Point` axes where a value, suffix, or action no longer fits one row, measured from the rendered fields.

## 0.11.0
### Minor Changes

- 4bb08ff: Replace the `trailing` snippet on `NumberField`, `Point`, and `Slider` with an `action` prop on `NumberField` and `Point` that joins an icon button to the input frame.

### Patch Changes

- 4bb08ff: Put `Point` axes in one row from 12rem for two, 18rem for three, and 24rem for four, the room six characters of value need.
- Updated dependencies [4bb08ff]
- Updated dependencies [4bb08ff]
  - @viamrobotics/tailwind-config@1.15.0

## 0.10.0
### Minor Changes

- d810518: Line up labeled fields in `Panel`, `Folder`, and any `field-grid` (needs the tailwind-config release that adds `field-grid`).
- d810518: Move the `Folder` chevron before its title, pointing right while closed and down while open.

### Patch Changes

- Updated dependencies [d810518]
- Updated dependencies [d810518]
  - @viamrobotics/tailwind-config@1.14.0

## 0.9.0
### Minor Changes

- 02cf9bf: `Slider` takes `aria-disabled` and `aria-describedby`. Held back, it keeps focus and ignores keys, drags, and track clicks.
- 02cf9bf: Childless `Select` and `MultiSelect` forward `aria-disabled` and `aria-describedby` to the trigger, after the hint id.

### Patch Changes

- 02cf9bf: `Checkbox` dims its box and label while `aria-disabled="true"`.
- Updated dependencies [02cf9bf]
- Updated dependencies [02cf9bf]
- Updated dependencies [02cf9bf]
  - @viamrobotics/prime-ui@0.9.0
  - @viamrobotics/tailwind-config@1.13.1

## 0.8.0
### Minor Changes

- ebf202a: Add a `Checkbox` control at the `control-label` scale, with indeterminate, hint, and error states.
- ebf202a: Add `MultiSelect`, prime-ui's `MultiSelect` at the same panel scale as `Select`, with the same parts, childless form, `label`, and `hint`.
- ebf202a: Add an opt-in `clearable` prop to `NumberField` and a per-axis `clearable` option to `Point`. An emptied field writes `undefined`, and a lone `-` does not count as empty.
- ebf202a: A childless `Select` takes a visible `label`, drawn in the same row as `NumberField` and `TextField` and naming the trigger, with `hint` working beside it.

### Patch Changes

- ebf202a: Fix control labels not dimming for a `disabled` control or inside a disabled `fieldset`.
- ebf202a: Fix `NumberField` showing the scrub cursor inside a disabled `fieldset`.
- ebf202a: Fix `NumberField` arrow keys stepping an off-grid value, such as 7.5 at step 1, past the point the stepper buttons reach. Both now snap to the next step.
- Updated dependencies [ebf202a]
- Updated dependencies [ebf202a]
- Updated dependencies [ebf202a]
- Updated dependencies [ebf202a]
- Updated dependencies [ebf202a]
  - @viamrobotics/prime-ui@0.8.0
  - @viamrobotics/tailwind-config@1.13.0

## 0.7.0
### Minor Changes

- 8a226c9: `Point` renders an `undefined` axis empty with a per-axis `placeholder`, and a childless `Select` fills its container's width and takes a `class` for its trigger.

### Patch Changes

- 8a226c9: A focused `NumberField` or `Slider` readout shows what was typed, so clearing it or a binding that clamps or rejects a partial number no longer rewrites the field mid-entry.

## 0.6.0
### Minor Changes

- 49ad89d: Share one `AccessibleName` across controls, add a `Folder` `indicator` snippet, and pass rest attributes to the roots.
- 49ad89d: `NumberField`, `Point`, and the `Slider` readout show prime-ui's `NumberInput` stepper after any `suffix` or `trailing` content.
- 49ad89d: Add a `trailing` snippet to `NumberField`, `Point`, and `Slider`, for content such as an icon button inside the right edge of the input's frame. `Point` passes it the axis, and `Slider` draws it in its readout.
- 49ad89d: `Point` stacks its axes one a row when its box is too narrow for a row of them: under 15rem for two axes, 22rem for three, and 29rem for four. Its root is now a size container, so give it a width where its parent would otherwise shrink it to its content.

### Patch Changes

- 49ad89d: Fix accessibility, behavior, and documentation defects across components.
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
  - @viamrobotics/prime-ui@0.7.0
  - @viamrobotics/tailwind-config@1.12.0

## 0.5.0
### Minor Changes

- 09e47ee: Add FileField, a compact labeled file chooser built on FileInput.

### Patch Changes

- 09e47ee: `Slider` sizes its thumb with the `slider-thumb-w-3` and `slider-thumb-h-3` utilities.
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
  - @viamrobotics/prime-ui@0.6.0
  - @viamrobotics/tailwind-config@1.10.0

## 0.4.2
### Patch Changes

- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
  - @viamrobotics/tailwind-config@1.9.0
  - @viamrobotics/prime-ui@0.5.0

## 0.4.1
### Patch Changes

- db601ca: Publish type declarations for `Tabs` and for the `Select`, `Tabs`, and `ToggleButtons` parts.
- Updated dependencies [db601ca]
  - @viamrobotics/prime-ui@0.4.1

## 0.4.0
### Minor Changes

- 0d4a44c: Add `summary` to `Folder`, a short text at the end of its title row.

### Patch Changes

- 0d4a44c: Fix `Point` so a cleared axis stays empty while typing instead of snapping back.
- 0d4a44c: Publish `Select` with its prop types, which shipped as `any`.
- Updated dependencies [0d4a44c]
- Updated dependencies [0d4a44c]
  - @viamrobotics/prime-ui@0.4.0
  - @viamrobotics/tailwind-config@1.8.1

## 0.3.0
### Minor Changes

- 48af973: Add `axes` to `Point`, so a single axis can set its own `min`, `max`, `step`, `suffix`, `state`, and `describedBy`, and a `details` snippet drawn under each axis field
- 48af973: Add a `state` prop to `Slider`

### Patch Changes

- 48af973: Widen the label gap on `NumberField`, `TextField`, `Slider`, and `ToggleButtons` to 8 px so the focus ring no longer touches the label
- 48af973: Size the `Slider` readout to the longest value in its range so long values are no longer clipped
- Updated dependencies [48af973]
  - @viamrobotics/tailwind-config@1.7.1

## 0.2.0
### Minor Changes

- dfee9ad: Add a `hint` prop to `NumberField`, `Point`, `Slider`, `ToggleButtons`, and a childless `Select`
- dfee9ad: Add a `state` prop to `NumberField` and `Point`
- dfee9ad: Add a `suffix` prop to `NumberField`, `Point`, and `Slider`
- dfee9ad: Add a `TextField` control

### Patch Changes

- Updated dependencies [dfee9ad]
- Updated dependencies [dfee9ad]
  - @viamrobotics/tailwind-config@1.7.0

## 0.1.0
### Minor Changes

- 27be2a2: Add prime-controls with NumberField and Point
- 312a8f0: Add a compact `Select` to prime-controls and inset the `Point` axis labels
- 152ca17: Add a compact `ToggleButtons` to prime-controls
- 312a8f0: Point, NumberField, Panel, and Slider require a `label` or `title`, `aria-label`, or `aria-labelledby` at the type level
- 282de98: Add Panel, Folder, Tabs, and Slider to prime-controls

### Patch Changes

- Updated dependencies [312a8f0]
- Updated dependencies [c637afa]
- Updated dependencies [65245cf]
- Updated dependencies [e7d53e5]
- Updated dependencies [c121f5a]
- Updated dependencies [312a8f0]
- Updated dependencies [312a8f0]
- Updated dependencies [62f5c3b]
- Updated dependencies [312a8f0]
- Updated dependencies [c06bc4c]
- Updated dependencies [312a8f0]
- Updated dependencies [312a8f0]
- Updated dependencies [62f5c3b]
- Updated dependencies [312a8f0]
- Updated dependencies [312a8f0]
- Updated dependencies [2b3c573]
- Updated dependencies [c56e514]
- Updated dependencies [312a8f0]
- Updated dependencies [1da8ed5]
- Updated dependencies [ae1a7ea]
  - @viamrobotics/tailwind-config@1.6.0
  - @viamrobotics/prime-ui@0.3.0
