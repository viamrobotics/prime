# @viamrobotics/prime-ui

## 0.12.0
### Minor Changes

- 2b6f4f1: `Tooltip` takes `closeOnClick`, and `false` keeps it open when its trigger is clicked.
- 2b6f4f1: `Tooltip.Content` takes `anchor`, the element the label is placed against in place of the trigger.

## 0.11.0
### Minor Changes

- 44d8f9a: A number field's unit suffix sits at the right edge until the stepper arrows show.

### Patch Changes

- Updated dependencies [44d8f9a]
- Updated dependencies [44d8f9a]
  - @viamrobotics/tailwind-config@1.17.0

## 0.10.0
### Minor Changes

- a72c5b4: Rename the notify option `onDismiss` to `ondismiss`.
- d4a14cf: Rename `codeSnippetLanguages`, `keybindingParts`, and `KeybindingsContext.matching` to `CODE_SNIPPET_LANGUAGES`, `splitKeybinding`, and `collectMatches`.

### Patch Changes

- Updated dependencies [d4a14cf]
  - @viamrobotics/tailwind-config@1.16.0

## 0.9.0
### Minor Changes

- 02cf9bf: `Select.Trigger` and `MultiSelect` honor `aria-disabled="true"`: they stay focusable and ignore every opening click and key.

### Patch Changes

- 02cf9bf: `Checkbox` honors `aria-disabled="true"`: stays focusable, ignores click, Enter, and Space, and draws the disabled icon color.
- Updated dependencies [02cf9bf]
  - @viamrobotics/tailwind-config@1.13.1

## 0.8.0
### Minor Changes

- ebf202a: `ToggleButtons.Item` honors `aria-disabled="true"`. It is styled as disabled, stays focusable, and ignores click, Enter, and Space.
- ebf202a: `Tooltip` content stays open while the pointer moves from the trigger onto it, so `interactive` defaults to `true`. Pass `interactive={false}` for the old behavior.

### Patch Changes

- ebf202a: Fix `Collapsible.Trigger` showing no disabled look. A disabled trigger shows the not-allowed cursor and disabled text, chevron included.
- ebf202a: Fix `ToggleButtons` leaving no Tab stop when `value` matches no option. The first enabled option takes it.
- Updated dependencies [ebf202a]
  - @viamrobotics/tailwind-config@1.13.0

## 0.7.2
### Patch Changes

- 8454667: Fix `Tabs` selecting the wrong tab when its trigger list is rebuilt with the same ids.

## 0.7.1
### Patch Changes

- 44bed22: `Banner` and `Toast` no longer add screen-reader tone text such as "Error: ", so a variant is styling and a live-region role only.
- Updated dependencies [44bed22]
  - @viamrobotics/tailwind-config@1.12.1

## 0.7.0
### Minor Changes

- 49ad89d: Require an accessible name on `Field` and prop-named components through the exported `AccessibleName` type, warning in development when unnamed.
- 49ad89d: `NumberInput` shows native-style step buttons that fit its frame, standalone or last in an `Input.Group`, exported as `NumberInput.Stepper`.
- 49ad89d: Add closable tabs, rename `Tooltip.Content`'s `placement` to `side`, and add chevron and indicator snippets.

### Patch Changes

- 49ad89d: Fix accessibility, behavior, and documentation defects across components.
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
  - @viamrobotics/tailwind-config@1.12.0

## 0.6.0
### Minor Changes

- 09e47ee: `Tabs.Trigger` takes an `actions` snippet for in-tab controls, with single-click move actions.
- 09e47ee: Add FileInput, a native file input showing chosen file names with a clear button.

### Patch Changes

- 09e47ee: `Combobox` announces its no-match message from a status region outside the listbox.
- 09e47ee: An overflowing `CodeSnippet` is a named, keyboard-scrollable region.
- 09e47ee: Requires bits-ui 2.21 and zag.js 1.48.
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
  - @viamrobotics/tailwind-config@1.10.0

## 0.5.0
### Minor Changes

- 0516abd: Add `Combobox`, a single-select input that filters its options as you type, with a bindable `query` for lists the consumer fetches.
- 0516abd: Add `DateRangePicker`, a start and end date picker in the `DatePicker` family, bound as a `DateRange`.
- 0516abd: Add a compact, file-style look to `Tabs` with `variant="file"`, styled by the new `file-tabs` and `file-tab` classes.
- 0516abd: Tabs can be reordered by keyboard and by drag, with the order held in a bindable `order` on `Tabs.List`.

### Patch Changes

- 0516abd: Give every floating panel (`Select`, `Combobox`, `DatePicker`, `DateRangePicker`, and the menus) the same `shadow-popover` elevation as `Popover`.
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
- Updated dependencies [0516abd]
  - @viamrobotics/tailwind-config@1.9.0

## 0.4.1
### Patch Changes

- db601ca: Publish a type declaration for `Banner.Progress`.

## 0.4.0
### Minor Changes

- 0d4a44c: Add a `portal` prop to every floating panel (`Dialog.Content`, `Takeover.Content`, `Popover.Content`, `Tooltip.Content`, `Menu.Content`, `ContextMenu.Content`, `Menubar.Content`, `Select.Content`, and `DatePicker.Content`). `false` renders the panel in place, and an element or a CSS selector renders it there

### Patch Changes

- Updated dependencies [0d4a44c]
  - @viamrobotics/tailwind-config@1.8.1

## 0.3.0
### Minor Changes

- c637afa: Add StatusDot, Menubar, elevation tokens, and compact control sizes
- e7d53e5: Add Breadcrumbs and Takeover
- c121f5a: Add DatePicker
- 62f5c3b: Add Toast and Notify, two notification stacks with actions and progress on one zag toast machine
- 62f5c3b: Add the clickOutside attachment and the keybindings registry
- 2b3c573: Add Banner and Progress, with their component classes and a pending tone in tailwind-config
- c56e514: Remove Select.Portal and MultiSelect.Portal: Select.Content now portals itself, like every other floating panel
- 1da8ed5: Add tone classes for `Progress` (`progress-success`) and `Switch` (`switch-success`), in info, success, warning, and danger

### Patch Changes

- 65245cf: Paint the warn `Field.StateIcon` in `warning-dark`, the color of the warn border
- 312a8f0: Keep focus on the pressed control after a press outside a Menubar menu, return it to the trigger after one outside a Menu, and put the Select listbox on `shadow-sm`
- 312a8f0: Localize DatePicker month buttons and mark out-of-range typed dates invalid
- c06bc4c: Move the docs to Astro 7 and load the Prism core before its language components so CodeSnippet highlights under a bundler that inlines CommonJS
- 312a8f0: Close parts wear `icon-button` only on their default icon, and `Breadcrumbs.Ellipsis` draws a `…` glyph on the text baseline
- 312a8f0: Drop the `@eslint/compat` dev dependency
- 312a8f0: Stop the page from scrolling when a Menubar menu opens
- ae1a7ea: Keep a toast at its full width when the region is placed at a start or end corner
- Updated dependencies [312a8f0]
- Updated dependencies [c637afa]
- Updated dependencies [c121f5a]
- Updated dependencies [312a8f0]
- Updated dependencies [312a8f0]
- Updated dependencies [2b3c573]
- Updated dependencies [312a8f0]
- Updated dependencies [1da8ed5]
  - @viamrobotics/tailwind-config@1.6.0

## 0.2.0
### Minor Changes

- fa6e9ee: Add Textarea, Switch, ToggleButtons, Collapsible, and Tabs.
- 59d1542: Adds Menu and ContextMenu.
- 17def35: Adds Tooltip, Popover, and Dialog.
- 61d65b8: Adds CodeSnippet, highlighted by prism through the code color tokens, which gain comment, function, keyword, and type, and the DockLeft and DockRight glyphs.

### Patch Changes

- 3e54765: Adds the warning-text token for readable amber text on light surfaces, used by the warning badge, hint, field state icon, and button fills, moves the input warn border to warning-dark, and darkens the icon button glyph to gray-7.
- 3e54765: Updates bits-ui to 2.20.2 and drops the menu content, separator, and forcemount workarounds it made unnecessary.
- ad3347a: Moves the Viam glyph sources under the Icon folder. The @viamrobotics/prime-ui/icons subpath is unchanged.
- Updated dependencies [6cc7253]
- Updated dependencies [6cc7253]
- Updated dependencies [17def35]
- Updated dependencies [3e54765]
- Updated dependencies [6cc7253]
- Updated dependencies [3e54765]
- Updated dependencies [ad3347a]
- Updated dependencies [61d65b8]
  - @viamrobotics/tailwind-config@1.5.0

## 0.1.0

### Minor Changes

- 8f55970: Add `prime-ui`, a Svelte 5 component library.

### Patch Changes

- Updated dependencies [ac91dd1]
- Updated dependencies [ac91dd1]
  - @viamrobotics/tailwind-config@1.4.0
