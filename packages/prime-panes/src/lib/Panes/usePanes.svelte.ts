import { getContext, setContext } from 'svelte';
import type { Snippet } from 'svelte';

import type { FloatSize } from '../FloatPanes/float-geometry.ts';
import type { FloatEntry, LayoutNode, PaneNode } from '../layout.ts';

import { createDrag } from './drag.svelte.ts';
import type { PanesDrag } from './drag.svelte.ts';
import { resolvePaneLabel } from './drag-source.ts';
import { createMoveMode } from './move-mode.svelte.ts';
import type { PanesMoveMode } from './move-mode.svelte.ts';
import { createPaneHosts } from './pane-hosts.ts';
import type { PaneHosts } from './pane-hosts.ts';
import { keepUnchangedLocations, listMountedIds, locatePanes } from './pane-location.ts';
import type { PaneLocation } from './pane-location.ts';
import type { PaneState } from './pane-state.ts';
import { createRegistry } from './registry.ts';
import type { PanesRegistry } from './registry.ts';

const PANES_KEY = Symbol('panes');

interface PanesContext<TData> {
	readonly idPrefix: string;
	readonly pane: Snippet<[PaneNode<TData>, PaneState]>;
	readonly empty: Snippet | undefined;
	readonly floatMinSize: (entry: FloatEntry<TData>) => FloatSize;
	readonly paneMinSize: ((pane: PaneNode<TData>) => FloatSize) | undefined;
	readonly reorderable: boolean;
	readonly registry: PanesRegistry;
	readonly hosts: PaneHosts;
	/** Every pane in the layout, by id. */
	readonly locations: ReadonlyMap<string, PaneLocation<TData>>;
	/** The ids of the panes that render: shown, or hidden in a stack and kept mounted. */
	readonly mountedIds: ReadonlySet<string>;
	readonly drag: PanesDrag<TData>;
	readonly move: PanesMoveMode<TData>;
	update: (transform: (root: LayoutNode<TData>) => LayoutNode<TData> | undefined) => boolean;
	resolvePaneLabel: (paneId: string) => string;
}

interface PanesOptions<TData> {
	idPrefix: string;
	pane: () => Snippet<[PaneNode<TData>, PaneState]>;
	empty: () => Snippet | undefined;
	floatMinSize: () => (entry: FloatEntry<TData>) => FloatSize;
	paneMinSize: () => ((pane: PaneNode<TData>) => FloatSize) | undefined;
	reorderable: () => boolean;
	unmountWhenHidden: () => (pane: PaneNode<TData>) => boolean;
	paneLabel: () => (pane: PaneNode<TData>) => string;
	layout: {
		get: () => LayoutNode<TData> | undefined;
		set: (next: LayoutNode<TData> | undefined) => void;
	};
}

export function providePanes<TData>({
	idPrefix,
	pane,
	empty,
	floatMinSize,
	paneMinSize,
	reorderable,
	unmountWhenHidden,
	paneLabel,
	layout
}: PanesOptions<TData>): PanesContext<TData> {
	const registry = createRegistry();
	const hosts = createPaneHosts();
	let previousLocations: ReadonlyMap<string, PaneLocation<TData>> = locatePanes(undefined);
	const locations = $derived.by(
		() => (previousLocations = keepUnchangedLocations(previousLocations, locatePanes(layout.get())))
	);
	const mountedIds = $derived(listMountedIds(locations, unmountWhenHidden()));
	const shared = { registry, layout: layout.get, reorderable, paneLabel, update };
	const move = createMoveMode(shared);
	const drag = createDrag({
		...shared,
		onstart: () => {
			if (move.source !== undefined) move.abandon();
		}
	});

	function update(transform: (root: LayoutNode<TData>) => LayoutNode<TData> | undefined) {
		const before = layout.get();
		if (!before) return false;

		const after = transform(before);
		if (after === before) return true;

		layout.set(after);
		// A deep $state parent stores a proxy of `after`, so only a change from `before` shows acceptance.
		return layout.get() !== before;
	}

	return setContext<PanesContext<TData>>(PANES_KEY, {
		idPrefix,
		get pane() {
			return pane();
		},
		get empty() {
			return empty();
		},
		get floatMinSize() {
			return floatMinSize();
		},
		get paneMinSize() {
			return paneMinSize();
		},
		get reorderable() {
			return reorderable();
		},
		registry,
		hosts,
		get locations() {
			return locations;
		},
		get mountedIds() {
			return mountedIds;
		},
		drag,
		move,
		update,
		resolvePaneLabel: (paneId) => resolvePaneLabel(layout.get(), paneId, paneLabel())
	});
}

export function usePanes(): PanesContext<unknown> {
	return getContext<PanesContext<unknown>>(PANES_KEY);
}
