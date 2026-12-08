# P.R.I.M.E.

Pretty Rad Interactive Modular Elements

Made with ❤️ at Viam

prime is Viam's set of Svelte 5 component libraries and the design tokens they share. The components are styled with Tailwind CSS v4. Each package publishes to npm on its own, so an application installs only the ones it uses.

## Documentation

The docs site is at [viamrobotics.github.io/prime](https://viamrobotics.github.io/prime/). Every package has a page there with live examples and its API.

## Packages

| Package | Description | Docs |
| --- | --- | --- |
| [`@viamrobotics/prime-ui`](https://www.npmjs.com/package/@viamrobotics/prime-ui) | Viam's Svelte 5 component library. | [prime-ui](https://viamrobotics.github.io/prime/packages/prime-ui/) |
| [`@viamrobotics/prime-panes`](https://www.npmjs.com/package/@viamrobotics/prime-panes) | Resizable, rearrangeable split-pane layouts for Svelte 5. | [prime-panes](https://viamrobotics.github.io/prime/packages/prime-panes/) |
| [`@viamrobotics/prime-tree`](https://www.npmjs.com/package/@viamrobotics/prime-tree) | Headless tree view for Svelte 5: the package owns behavior and accessibility, the consumer owns every row. | [prime-tree](https://viamrobotics.github.io/prime/packages/prime-tree/) |
| [`@viamrobotics/prime-controls`](https://www.npmjs.com/package/@viamrobotics/prime-controls) | Compact realtime controls for Svelte 5 tool panels: number fields, vectors, and sliders, grouped by panels, folders, and tabs. | [prime-controls](https://viamrobotics.github.io/prime/packages/prime-controls/) |
| [`@viamrobotics/prime-editor`](https://www.npmjs.com/package/@viamrobotics/prime-editor) | A CodeMirror 6 code editor for Svelte 5, themed with Viam's code tokens, with a diff view. | [prime-editor](https://viamrobotics.github.io/prime/packages/prime-editor/) |
| [`@viamrobotics/prime-charts`](https://www.npmjs.com/package/@viamrobotics/prime-charts) | Svelte 5 charts built on LayerCake, themed with Viam's tokens. | [prime-charts](https://viamrobotics.github.io/prime/packages/prime-charts/) |
| [`@viamrobotics/prime-map`](https://www.npmjs.com/package/@viamrobotics/prime-map) | MapLibre maps for Svelte 5, with markers, map controls, and an optional Three.js bridge. | [prime-map](https://viamrobotics.github.io/prime/packages/prime-map/) |
| [`@viamrobotics/tailwind-config`](https://www.npmjs.com/package/@viamrobotics/tailwind-config) | Viam's shared Tailwind CSS v4 configuration. | [tailwind-config](https://viamrobotics.github.io/prime/packages/tailwind-config/) |
| [`@viamrobotics/tweakpane-config`](https://www.npmjs.com/package/@viamrobotics/tweakpane-config) | Viam-themed Theme preset for svelte-tweakpane-ui. | [tweakpane-config](https://viamrobotics.github.io/prime/packages/tweakpane-config/) |

## Getting started

Most applications start with `@viamrobotics/prime-ui`. Its [Installation section](https://viamrobotics.github.io/prime/packages/prime-ui/#installation) covers the package, the stylesheet, and the Tailwind setup. If you are moving from `@viamrobotics/prime-core`, read the [migration guide](https://viamrobotics.github.io/prime/migrating/).

## Development

The repository is a pnpm workspace. It needs Node 24, pinned in `.nvmrc`, and pnpm 10.

```bash
pnpm install                                   # install every workspace package
pnpm build                                     # build the whole workspace, in dependency order
pnpm check                                     # svelte-check
pnpm lint                                      # eslint
pnpm format                                    # prettier --check
pnpm test                                      # vitest
pnpm --filter @viamrobotics/prime-docs dev     # run the docs site against package source
```

`pnpm --filter <package> run <script>` runs one package and the packages it depends on.

## Contributing

A change to a published package needs a changeset. Run `pnpm changeset`, pick the packages and the bump for each, and commit the file it writes with your change.

## License

Copyright 2021-2023 Viam Inc.

Apache 2.0 - See [LICENSE](https://github.com/viamrobotics/prime/blob/main/LICENSE) file
