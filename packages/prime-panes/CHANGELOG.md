# @viamrobotics/prime-panes

## 0.5.1
### Patch Changes

- 566732a: Move pane move announcment to not affect layout

## 0.5.0
### Minor Changes

- 3c5827e: Pane content now mounts once and keeps its state while the pane moves, swaps, stacks, unstacks, floats, docks, or reorders. Each pane renders once at the root and moves into its place in the layout as a DOM node, so a canvas keeps its rendering context and a scroll container keeps its offset. Focus survives too. Where the browser supports `moveBefore`, so do iframe documents and running animations.
  
  Breaking: inactive stacked panes now stay mounted, hidden and `inert`, by default. `keepInactiveMounted` is removed. To unmount a costly pane while its tab is inactive, return `true` for it from the new `unmountWhenHidden` prop, such as `unmountWhenHidden={(pane) => pane.data.kind === 'video'}`.
  
  `PaneState` gains `isHidden`, and the pane's wrapper gains `data-hidden`, while the pane is an inactive tab kept mounted. Use it to pause costly work, such as rendering a canvas.
  
  Server rendering still draws each pane in its place. When the page hydrates, each server-rendered pane is replaced by the one the browser keeps for the life of the page.

## 0.4.0
### Minor Changes

- d4a14cf: Rename the `dragIgnore` attachment to `ignoreDrag`.

### Patch Changes

- Updated dependencies [d4a14cf]
  - @viamrobotics/tailwind-config@1.16.0

## 0.3.0
### Minor Changes

- ebf202a: Add `paneMinSize` to `Panes`, a per-pane minimum size that sizes each split panel from the panes it holds, and export `findNode` and `FoundNode`.

### Patch Changes

- Updated dependencies [ebf202a]
  - @viamrobotics/tailwind-config@1.13.0

## 0.2.0
### Minor Changes

- 49ad89d: Require a name on `Panes.TabList` and `Panes.MoveTrigger`, and draw tabs and focus rings with tailwind-config classes.

### Patch Changes

- 49ad89d: Fix accessibility, behavior, and documentation defects across components.
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
- Updated dependencies [49ad89d]
  - @viamrobotics/tailwind-config@1.12.0

## 0.1.3
### Patch Changes

- 09e47ee: Float windows keep their size with zag.js 1.48.
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
- Updated dependencies [09e47ee]
  - @viamrobotics/tailwind-config@1.10.0

## 0.1.2
### Patch Changes

- c06bc4c: Run the browser specs on Playwright 1.65
- 312a8f0: Drop the `@eslint/compat` dev dependency
- 5fd36fa: Keep a float window from scrolling when code scrolls its overflowing content into view
- Updated dependencies [312a8f0]
- Updated dependencies [c637afa]
- Updated dependencies [c121f5a]
- Updated dependencies [312a8f0]
- Updated dependencies [312a8f0]
- Updated dependencies [2b3c573]
- Updated dependencies [312a8f0]
- Updated dependencies [1da8ed5]
  - @viamrobotics/tailwind-config@1.6.0

## 0.1.1
### Patch Changes

- 6cc7253: Drop SvelteKit and adapter-static from the package tooling and remove the playground apps. Each package's demo now lives on its docs page. No runtime change: the published files are the same.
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

- d1f81e7: Add floating panes, windows drawn over a layout through a new `float` node.
- 251db48: Add `@viamrobotics/prime-panes`, resizable and rearrangeable split-pane layouts for Svelte 5.

### Patch Changes

- Updated dependencies [ac91dd1]
- Updated dependencies [ac91dd1]
  - @viamrobotics/tailwind-config@1.4.0
