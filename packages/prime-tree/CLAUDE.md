# @viamrobotics/prime-tree

Headless tree view for Svelte 5. The package owns behavior and accessibility: keyboard navigation, roving focus, selection, expansion, and the ARIA attributes. The consumer owns every row's markup through a `node` snippet, and the tree draws nothing of its own. Behavior comes from the zag.js tree view machine. Nodes are the consumer's own type, described to the tree by accessor functions.

## Layout

- `src/lib/Tree/tree-accessors.ts`: `TreeAccessors`, the functions that describe a consumer's node type: `getValue`, `getLabel`, `getChildren`, and the optional `getChildCount` and `isDisabled`. Type only.
- `src/lib/Tree/tree-node-state.ts`: `TreeNodeState`, the `node` snippet's second argument. Type only.
- `src/lib/Tree/branch-click.ts`: `TreeBranchClick`, what a click or Enter on a branch row does. Type only.
- `src/lib/Tree/Tree.svelte`: the root. It renders the `role="tree"` element and takes `nodes`, the accessors, `bind:expanded`, `bind:selected`, `selectionMode`, `branchClick`, the `node` snippet, and an optional `children` snippet that renders the root rows itself. It drops a disabled node from each selection and expansion change before the change reaches the binding, unless the binding already held it.
- `src/lib/Tree/tree-collection.ts`: `buildTreeCollection`, which turns `nodes` and the accessors into the zag collection under one shared root node.
- `src/lib/Tree/accessible-name.ts`: `AccessibleName`, the union that makes `Tree` require `aria-label` or `aria-labelledby`.
- `src/lib/Tree/useTree.svelte.ts`: the two contexts. `provideTree` carries the machine api, the `node` snippet, and `branchClick` from the root to the parts, and `provideTreeNode` carries one node, its index path, its sibling count, and its state from `TreeNodeRow` to the parts inside its snippet. Both take a thunk per value and build the getters themselves.
- `src/lib/Tree/disabled-node.ts`: marks a row disabled and drops its click and activation keys. zag reads `disabled` off the node object, so a node disabled only through `isDisabled` gets its state, `aria-disabled`, and guards here.
- `src/lib/Tree/select-all.ts`: recognizes Ctrl+A and Meta+A outside an editable element. `Tree` selects every node on it in multiple mode, collapsed ones included, as the WAI-ARIA tree pattern specifies.
- `src/lib/Tree/omit-keys.ts`: copies a props object without the named keys. `Tree` drops zag's tree name and `Item` drops zag's `aria-current` with it before the consumer's attributes merge, because zag's `mergeProps` skips a later `undefined`.
- `src/lib/Tree/defer-focus.ts`: defers zag's focus notification by a microtask, because a synchronous focus inside zag's keydown transition re-enters the machine and Shift+Arrow extends the selection from the wrong row.
- `src/lib/Tree/TreeNodes.svelte` and `TreeNodeRow.svelte`: the internal recursion. They call the `node` snippet once per visible node and are not exported.
- `src/lib/Tree/{Branch,BranchControl,BranchTrigger,BranchContent,Item,Indicator,IndentGuide,Row}.svelte`: the parts a `node` snippet places. `Branch` and `Item` are `role="treeitem"` and set `--depth`, `BranchControl` and `Item` hold the roving `tabindex`, `BranchContent` is `role="group"`, and `Indicator` and `IndentGuide` are `aria-hidden`. Each renders one element, spreads the consumer's attributes over its own, and renders `children`. `BranchContent` renders one row per child node, or its `children` snippet with the child nodes when the consumer arranges the rows itself. `Row` renders one node through the `node` snippet, for such a snippet, and no element of its own. `BranchControl` mirrors `aria-expanded` from the node state, because focus rests on it and not on the `treeitem`, and replaces zag's click and activation keys with its own toggle when `branchClick` is `'toggle'`.
- `src/lib/Tree/tree.ts`: builds the compound `Tree` export from the root and its parts.
- `src/lib/index.ts`: the public exports.
- `src/lib/**/__tests__/`: the specs, excluded from the published package.
- `test/`: shared test infrastructure, never published. `tailwind.css` is the stylesheet the fixtures import, `nodes.ts` holds the shared node data, `locators.ts` holds the row queries several specs share, and `fixtures/` holds the wrapper components specs render.
- The demos live on the package's page in [docs](../../docs/), under `src/content/docs/packages/prime-tree/`. Run `pnpm --filter @viamrobotics/prime-docs dev` to see them against this package's source.
- `styles.css`: the consumer's Tailwind entry. It imports the tokens and points Tailwind at `dist`.

## Commands

```bash
pnpm --filter @viamrobotics/prime-docs dev    # docs site; this package resolves to its source and hot-reloads
pnpm --filter @viamrobotics/prime-tree build    # svelte-package + publint
pnpm --filter @viamrobotics/prime-tree check    # svelte-check
pnpm --filter @viamrobotics/prime-tree test     # vitest
pnpm --filter @viamrobotics/prime-tree lint     # eslint
pnpm --filter @viamrobotics/prime-tree format   # prettier --check
```

Tests named `*.svelte.spec.ts` run in Chromium through `@vitest/browser-playwright`, at a 1000 by 1400 viewport. Browser specs pin the keyboard behavior, so a change to focus or selection needs a spec that presses the real key.

## Conventions

- Svelte 5 runes only. See [.claude/rules/svelte.md](../../.claude/rules/svelte.md).
- State flows through `bind:expanded` and `bind:selected`, never a change callback. A function binding can refuse a change by not assigning.
- No zag.js names in the public API, except `selectionMode` and the part names (`Branch`, `BranchControl`, `BranchTrigger`, `BranchContent`, `Item`, `Indicator`, `IndentGuide`, `Row`), which have no web-standard alternative. Every other prop uses web-standard or the package's own vocabulary.
- No styling. The tree sets no indentation, icons, or colors. It exposes `depth` in the state and a `--depth` custom property on each row.
- Tailwind classes reference `@viamrobotics/tailwind-config` tokens only.
