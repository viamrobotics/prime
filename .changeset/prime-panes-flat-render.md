---
'@viamrobotics/prime-panes': minor
---

Pane content now mounts once and keeps its state while the pane moves, swaps, stacks, unstacks, floats, docks, or reorders. Each pane renders once at the root and moves into its place in the layout as a DOM node, so a canvas keeps its rendering context and a scroll container keeps its offset. Focus survives too. Where the browser supports `moveBefore`, so do iframe documents and running animations.

Breaking: inactive stacked panes now stay mounted, hidden and `inert`, by default. `keepInactiveMounted` is removed. To unmount a costly pane while its tab is inactive, return `true` for it from the new `unmountWhenHidden` prop, such as `unmountWhenHidden={(pane) => pane.data.kind === 'video'}`.

`PaneState` gains `isHidden`, and the pane's wrapper gains `data-hidden`, while the pane is an inactive tab kept mounted. Use it to pause costly work, such as rendering a canvas.

Server rendering still draws each pane in its place. When the page hydrates, each server-rendered pane is replaced by the one the browser keeps for the life of the page.
