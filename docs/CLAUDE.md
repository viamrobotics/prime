# @viamrobotics/prime-docs

The documentation site for the prime monorepo. Astro + Starlight. Every library package is demonstrated on its own page, with live Svelte islands that sit beside the page.

## Stack

| Layer  | Tool                                                                                        |
| ------ | ------------------------------------------------------------------------------------------- |
| Site   | Astro + [@astrojs/starlight](https://starlight.astro.build/)                                |
| Theme  | [`starlight-theme-nova`](https://starlight-theme-nova.vercel.app/) (Viam's Starlight theme) |
| Styles | Tailwind CSS v4 + `@viamrobotics/tailwind-config`                                           |
| Deploy | GitHub Pages via `peaceiris/actions-gh-pages`                                               |

## Layout

- `src/content/docs/`: markdown pages, picked up by Starlight's `docsLoader`. Each package has a folder, `packages/<package>/`, whose `index.mdx` is the package's page, with its islands beside it. prime-ui adds one page per component at `packages/prime-ui/components/<slug>/index.mdx`, nested under the package so everything about prime-ui sits together, and one per utility at `packages/prime-ui/utilities/<slug>/index.mdx`. prime-controls adds one page per component at `packages/prime-controls/components/<slug>/index.mdx`, and its package page is an overview that lists them. A page with no islands, such as `components/state.mdx`, stays a flat file. The Components and Utilities sidebar groups come from `sidebarPages` in `sidebar-pages.mjs`, which lists every page in a directory as one flat group, since Starlight's `autogenerate` would turn each page folder into a group of its own. `sidebar.order` in frontmatter pins the page order.
- `src/loaders/components.ts`: a content-layer loader. `packageComponents({ name, lib, links })` turns a package's `src/lib` into a collection with one entry per root export in `index.ts` plus one per compound part (from the `Object.assign` barrels). Each entry has its `@component` block rendered as markdown and its `Props` interface parsed into a props table (`parse-component.ts`, the pure part, has unit specs under `src/loaders/__tests__/`, beside specs for the loader's `readRoots` and `collectEntries`). Links to sibling `.svelte` files inside a doc block become docs links, either page links or in-page anchors, as `links` says. It reads source, not `dist`, because `svelte-package` strips the TypeScript the props come from.
- `src/content.config.ts`: registers the `docs` collection plus one component collection per Svelte package: `prime-ui`, `prime-panes`, `prime-tree`, `prime-controls`, `prime-editor`, `prime-charts`, and `prime-map`. `prime-ui` and `prime-controls` are `"pages"` collections, the rest `"anchors"`.
- `src/components/doc/`: `ComponentIntro.astro` (the rendered doc block), `PropsTable.astro`, and `PartsDoc.astro` (every part with its own doc and table). Each takes `name`, the entry id (`select`, or `select/trigger` for a part), and `collection`, which defaults to `prime-ui`. `PageIndex.astro` takes `directory`, a folder of pages relative to `src/content/docs/`, and lists every page directly under it with its title and description, in `sidebar.order` then slug order, each linking to `./<last segment of directory>/<slug>/`. A package overview uses it to list its component pages, and its utility pages when it has any. `KeyboardTable.astro` renders a page's key bindings from a `bindings` list, with the same table markup as `PropsTable.astro`: `keys` is notation such as `Enter / Space` or `Shift + Tab`, each key becomes a `<kbd>`, and `text` holds input that is not a named key. Both tables carry an `aria-label` and head each row with a `<th scope="row">`. `PropsTable` names its table `Props of <name>`, and `KeyboardTable` names its table `Keyboard bindings` unless `label` says otherwise, which a page with two keyboard tables uses to tell them apart. `Example.astro` wraps a live island with its own source underneath: pass the island in the slot and its file text as `code` via a `?raw` import, so the code a reader copies is the file rendering above it. It also takes `height` for islands that need a fixed frame. `inline-code.ts` and `key-tokens.ts` hold the pure helpers the tables use, with specs under `src/components/doc/__tests__/`, beside the `*.astro.spec.ts` specs that render each table through Astro's container API. Pages import the components through the `@docs/*` tsconfig alias (`@docs/doc/PropsTable.astro`).
- `src/components/landing/`: `PackageGrid.astro` is the grid of package tiles on the landing page, imported as `@docs/landing/PackageGrid.astro`. Each tile is one link to a package page, with a decorative preview above the package name and a one-line caption of the task it serves. `PackageTile.astro` is one tile, with the preview in its slot. The previews are static markup in token utilities and component classes, hidden from assistive technology, with no script and no island. The prime-ui tile is written out in the grid because it spans two columns.
- `src/components/Sandbox.svelte`: the shared live prop-tweaking shell, imported by demos as `@docs/Sandbox.svelte`.
- Each page's islands sit beside it, in the page's folder, and the page imports them as `./<X>Demo.svelte`. For prime-ui, `packages/prime-ui/components/<slug>/<X>Demo.svelte` configures the Sandbox for that component, and `<X>Showcase.svelte` renders its states. A prime-controls component page has no Sandbox and leads with one of its recipe islands. The islands that span several controls sit beside the package overview. Each is a `.svelte` file hydrated as an Astro island (`client:visible`), since a component cannot be passed as an island prop from MDX. Starlight's loader only picks up `.md`/`.mdx`, so the Svelte files living inside `content/docs` are invisible to it.
- `src/components/Head.astro`: overrides Starlight's head to run `src/theme-bridge.ts`. The bridge mirrors Starlight's `data-theme` into the `dark` and `light` classes that the token package's dark variant reads. A browser spec under `src/components/__tests__/` covers it, as it does `Sandbox.svelte` and `theme.svelte.ts`. `Sandbox.ssr.spec.ts` beside them renders the Sandbox on the server.
- `src/components/theme.svelte.ts`: exposes the site theme to islands whose library has its own theme switch. The tweakpane-config islands use it to pick between `primeTheme` and `primeThemeDark`.
- `source-aliases.mjs`: one alias list that resolves every workspace library to its source. `astro.config.mjs` applies it under `serve` only, and `vitest.config.ts` applies it always.
- `src/tailwind.css`: pulls in Tailwind, the tokens, the dark variant, and each package's `styles.css`. It is referenced from `customCss` in `astro.config.mjs`. It has an `@source` per Svelte package pointing at that package's `src/lib`, so island markup gets its utility classes. Site-level overrides of Starlight's own CSS go at the bottom, each with a comment naming what it corrects.

## Page templates

Every page is one of four kinds. Each kind has a fixed `##` sequence.

| Kind                | Pages                                                                          | `##` sequence                                                                 |
| ------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Component page      | each prime-ui and prime-controls component page                                | `Anatomy`, `Usage`, slot, `Styling`, `Keyboard`, `API`                        |
| Single-page package | prime-panes, prime-tree, prime-editor, prime-charts, prime-map                 | `Installation`, then the component page sequence                              |
| Package overview    | prime-ui, prime-controls                                                       | `Installation`, `Usage`, slot, `Components`, then `Utilities` when it has any |
| Config package      | tailwind-config, tweakpane-config                                              | `Installation`, `Usage`, then the package's own sections                      |

Two page shapes sit outside the kinds. A utility page, such as `utilities/click-outside`, is `Usage` then `API`. A concept or reference page, such as `components/state.mdx` or `component-classes.mdx`, is free-form. The migration guide, `src/content/docs/migrating.mdx`, is one of these. It sits at the root of `src/content/docs/` because it maps `@viamrobotics/prime-core` onto several packages, and its sidebar entry is at the top level, directly after Introduction.

### Component page

A component page follows one template, modeled on the bits-ui and Zag docs, in this order:

1. Frontmatter, `<ComponentIntro>`, the Sandbox demo island, then three or four bullets of what the component gives you.
2. `## Anatomy`, compounds only: a code block of the part tree with no props.
3. `## Usage`: one `### ` recipe per task (two-way binding, fully controlled, the custom snippet, in a field), each a sentence or two of prose and an `<Example>` whose island lives beside the page as `<Recipe>.svelte` and imports only from the package the page documents, so its source is pasteable. A page with no Sandbox demo leads with one of its recipe islands. The last recipe is `### States`, the showcase island, on a page that has one.
4. `## Styling`: where `class` lands, which snippets replace internal decoration, and a table of the data attributes bits-ui sets, verified against the bits-ui source, not from memory.
5. `## Keyboard`: a `<KeyboardTable>` of keys and actions, verified the same way. Native inputs say so in one line.
6. `## API`: `<PropsTable>`, then `<PartsDoc>` for compounds.

Prose that is not the component's own contract (how it relates to other components, the state model) stays in the MDX. Everything else comes from the source comments, so fix wording there, not here.

### Rules shared by every kind

- **Fixed sections never reorder.** `## Anatomy` appears only when the components nest. On a component page and a single-page package, `## Usage`, `## Styling`, `## Keyboard`, and `## API` are always present, and `## API` is the last `##`.
- **One slot for page-specific sections.** A `##` that is not in the fixed list sits between `## Usage` and the next fixed section.
- **One package lead.** A package page opens with a sentence that starts with the package name in backticks. Next comes the caution `<Aside>`, with identical wording on every package whose version is below 1.0.0: `The public API is unstable until 1.0. Expect breaking changes in minor releases.` Then comes the demo island when the page has one, then bullets of what the package gives you.
- **One Installation shape.** `## Installation` is a `<Steps>` list of two steps. Step 1 is the install command, naming every peer with the range from the package's `package.json`. Step 2 is the stylesheet import. tweakpane-config has no stylesheet, so its Installation is the install step alone. Optional setup goes to `## Usage` or a section of its own.
- **The last `## Usage` recipe is `### States`** on a page with a showcase island.

## Commands

```bash
pnpm --filter @viamrobotics/prime-docs dev       # astro dev; every package resolves to its source and hot-reloads
pnpm --filter @viamrobotics/prime-docs build     # package builds of prime-ui, prime-panes, prime-tree, prime-controls, prime-editor, prime-charts, prime-map, and tweakpane-config, then astro build
pnpm --filter @viamrobotics/prime-docs check     # svelte-check over src against each library's built types
pnpm --filter @viamrobotics/prime-docs lint      # eslint over the .astro, .svelte, .ts, and .mjs sources, with jsx-a11y added for .astro
pnpm --filter @viamrobotics/prime-docs test      # vitest: client, ssr, server, and astro projects, described below
pnpm --filter @viamrobotics/prime-docs preview   # astro preview against dist/
```

`check` runs `astro sync`, which generates the `astro:content` types under `.astro/`, then svelte-check over `src` with each library resolved through its `dist` types, which its wireit dependencies build first. `tsconfig.json` excludes `astro.config.mjs`, since that file imports the Starlight theme, whose own types do not typecheck.

`test` runs four Vitest projects, each routed by its spec's file name. `client` runs `*.svelte.spec.ts` in Chromium. `ssr` runs `*.ssr.spec.ts` in node, server-rendering Svelte components with `render` from `svelte/server`, which fails on a component that reads `window` while it renders. `server` runs every other `*.spec.ts` in node, for the loader and helper modules. `astro` runs `*.astro.spec.ts` in node with the Vite config `getViteConfig` builds from `astro.config.mjs`, so a spec can render an `.astro` component through Astro's container API. A spec that renders a component reading `astro:content` mocks that module with `vi.mock`, so it never depends on an `astro sync` data store.

`astro dev` is the dev loop for every package. The aliases in `source-aliases.mjs` point each workspace library at its source, and `astro.config.mjs` applies them only under `serve`. `astro build` keeps each package's `svelte` export (`dist`), so the deployed site renders the published artifact. The docs `build` wireit script depends on the `package` build of each library that has one, and `vitest.config.ts` applies the aliases so the docs specs run without a package build.

## Content conventions

- **Use `.mdx`, not `.md`** for content pages. MDX lets you import Starlight components (`<CardGrid>`, `<LinkButton>`, `<Aside>`, `<Steps>`, etc.) for richer layout, and it cleanly handles `import.meta.env.BASE_URL` when you need it for static-asset links.
- **Always use relative paths** for internal links: `./packages/prime-ui/` from the index, `../tailwind-config/` between sibling package pages, `../prime-ui/components/button/` from a package page into a component page. Absolute paths starting with `/` are NOT base-prefixed automatically by Starlight or Astro, so they ship to the browser as same-origin links and break under the `/prime/` deploy base.
- For Starlight hero `actions` frontmatter, the same rule applies: use `./` or `../` paths. The hero template renders the `link` field as a raw `<a href>` with no base awareness.

## How URLs work

`DOCS_BASE` and `DOCS_SITE` drive only Starlight's config in `astro.config.mjs`:

- `base` reads `DOCS_BASE`, defaulting to `/prime/`. The PR-preview workflow sets it to `/prime/pr-preview/pr-<N>/`.
- `site` reads `DOCS_SITE`.

No package reads either variable.

## Adding a package page

1. Add the page at `src/content/docs/packages/<package>/index.mdx` and put its islands beside it. A package with many components, as prime-ui has, adds one page per component, each an `index.mdx` in a folder of its own, and the package overview lists them with `<PageIndex directory="packages/<package>/components" />`.
2. If the package exports Svelte components, add a collection for it in `src/content.config.ts` with `components("<package>", "anchors")`, or `"pages"` when each component gets its own page. Pass the collection name to the `doc/` components with `collection="<package>"`.
3. Add the package's aliases to `source-aliases.mjs`: one entry for `/styles.css` if it has one, and one anchored entry for the bare specifier that points at `src/lib/index.ts`. Add the same entries for any other subpath export.
4. In `src/tailwind.css`, import the package's `styles.css` and add an `@source` for its `src/lib`.
5. Add the package's `package` script to the `dependencies` of the docs `build` script in [package.json](package.json), and its `dist`, `src/lib`, and `styles.css` globs to that script's `files`. A package with no build, such as tailwind-config, needs neither, and one with no component collection, such as tweakpane-config, needs no `src/lib` glob.
6. Add a sidebar entry under Packages in `astro.config.mjs`.
7. Add a `<PackageTile>` for the package to `src/components/landing/PackageGrid.astro`, in sidebar order, with a caption that names the task the package serves and a small static preview in its slot. Every package has a tile there.
