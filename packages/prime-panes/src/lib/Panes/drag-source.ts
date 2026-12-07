import type { LayoutNode, PaneNode } from '../layout.ts';

import { findPane, findStack, findStackHolding } from './list-panes.ts';
import { joinLabels } from './move-wording.ts';
import { findShownPaneId } from './shown-pane.ts';

/**
 * What a drag or move acts on. A `float` source names a float entry, and the others name a pane or
 * a stack.
 */
export type DragSource =
	| { type: 'pane'; id: string }
	| { type: 'stack'; id: string }
	| { type: 'float'; id: string };

export type FloatSource = Extract<DragSource, { type: 'float' }>;

export type DockSource = Exclude<DragSource, FloatSource>;

type PaneLabel<TData> = (pane: PaneNode<TData>) => string;

/**
 * What a window's `content` docks as. A window of a split or a float has no single pane to dock, so
 * the pane holding the trigger stands for it, and without one there is no source.
 */
export function resolveDockSource(
	content: LayoutNode<unknown>,
	triggerPaneId: string | undefined
): DockSource | undefined {
	switch (content.type) {
		case 'pane':
		case 'stack':
			return { type: content.type, id: content.id };
		case 'split':
		case 'float':
			return triggerPaneId === undefined ? undefined : { type: 'pane', id: triggerPaneId };
		default:
			return content satisfies never;
	}
}

export function isSourcePresent<TData>(
	root: LayoutNode<TData> | undefined,
	source: DockSource
): boolean {
	switch (source.type) {
		case 'stack':
			return findStack(root, source.id) !== undefined;
		case 'pane':
			return findPane(root, source.id) !== undefined;
		default:
			return source satisfies never;
	}
}

/** The pane shown in the source's slot, which is the source itself outside a stack. */
export function findSourceShownPaneId<TData>(
	root: LayoutNode<TData> | undefined,
	source: DockSource
): string | undefined {
	const stack =
		source.type === 'stack' ? findStack(root, source.id) : findStackHolding(root, source.id);
	return stack ? findShownPaneId(stack) : source.id;
}

export function collectSourcePanes<TData>(
	root: LayoutNode<TData> | undefined,
	source: DragSource
): PaneNode<TData>[] {
	switch (source.type) {
		case 'pane': {
			const pane = findPane(root, source.id);
			return pane ? [pane] : [];
		}
		case 'stack':
			return findStack(root, source.id)?.panes ?? [];
		case 'float':
			return [];
		default:
			return source satisfies never;
	}
}

/** Falls back to `paneId` when it names no pane. */
export function resolvePaneLabel<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string,
	paneLabel: PaneLabel<TData>
): string {
	const pane = findPane(root, paneId);
	return pane ? paneLabel(pane) : paneId;
}

/** Joins a stack's labels into one. A `float` source, or one that names nothing, reads as its id. */
export function formatSourceLabel<TData>(
	root: LayoutNode<TData> | undefined,
	source: DragSource,
	paneLabel: PaneLabel<TData>
): string {
	switch (source.type) {
		case 'pane':
			return resolvePaneLabel(root, source.id, paneLabel);
		case 'stack': {
			const stack = findStack(root, source.id);
			if (!stack) return source.id;
			return joinLabels(stack.panes.map((pane) => resolvePaneLabel(root, pane.id, paneLabel)));
		}
		case 'float':
			return source.id;
		default:
			return source satisfies never;
	}
}

/** Labels the slot the source fills. A stacked pane stands for its whole stack. */
export function formatSlotLabel<TData>(
	root: LayoutNode<TData> | undefined,
	source: DragSource,
	paneLabel: PaneLabel<TData>
): string {
	if (source.type !== 'pane') return formatSourceLabel(root, source, paneLabel);

	const stack = findStackHolding(root, source.id);
	const slot: DragSource = stack ? { type: 'stack', id: stack.id } : source;
	return formatSourceLabel(root, slot, paneLabel);
}
