import type { LayoutNode, PaneNode, StackNode } from '../layout.ts';

import { findShownPaneId } from './shown-pane.ts';

/** Where one pane sits in the layout, read from the tree instead of from the components that render it. */
export interface PaneLocation<TData> {
	node: PaneNode<TData>;
	/** The pane's stack, with `activeId` naming the pane it shows. `undefined` outside a stack. */
	stack: StackNode<TData> | undefined;
	/** The innermost float entry holding the pane, or `undefined` in the base. */
	floatEntryId: string | undefined;
	/**
	 * Names the element the pane renders into. It changes exactly when the layout recreates that
	 * element, so it follows how `PanesNode` keys nodes and where each renderer places its children.
	 */
	slotKey: string;
}

export function locatePanes<TData>(
	root: LayoutNode<TData> | undefined
): Map<string, PaneLocation<TData>> {
	const locations = new Map<string, PaneLocation<TData>>();

	function visit(node: LayoutNode<TData>, parentKey: string, floatEntryId: string | undefined) {
		const key = `${parentKey}/${node.type}:${node.id}`;
		switch (node.type) {
			case 'pane':
				locations.set(node.id, { node, stack: undefined, floatEntryId, slotKey: key });
				return;
			case 'stack': {
				const stack = showValidPane(node);
				for (const pane of node.panes) {
					locations.set(pane.id, { node: pane, stack, floatEntryId, slotKey: `${key}/${pane.id}` });
				}
				return;
			}
			case 'split':
				visit(node.first, `${key}.first`, floatEntryId);
				visit(node.second, `${key}.second`, floatEntryId);
				return;
			case 'float':
				if (node.base) visit(node.base, `${key}.base`, floatEntryId);
				for (const entry of node.floats) visit(entry.content, `${key}.entry:${entry.id}`, entry.id);
				return;
			default:
				return node satisfies never;
		}
	}

	if (root) visit(root, '', undefined);
	return locations;
}

/**
 * Returns `previous` when `next` places every pane where `previous` did, such as after a resize, so
 * nothing that reads the locations runs again.
 */
export function keepUnchangedLocations<TData>(
	previous: ReadonlyMap<string, PaneLocation<TData>>,
	next: ReadonlyMap<string, PaneLocation<TData>>
): ReadonlyMap<string, PaneLocation<TData>> {
	if (previous.size !== next.size) return next;
	for (const [paneId, location] of next) {
		const before = previous.get(paneId);
		if (!before || !isSameLocation(before, location)) return next;
	}
	return previous;
}

function isSameLocation<TData>(before: PaneLocation<TData>, after: PaneLocation<TData>) {
	return (
		before.node === after.node &&
		before.slotKey === after.slotKey &&
		before.floatEntryId === after.floatEntryId &&
		before.stack?.activeId === after.stack?.activeId &&
		before.stack?.panes === after.stack?.panes
	);
}

/** The ids of the panes that render: shown, or hidden in a stack and kept mounted. */
export function listMountedIds<TData>(
	locations: ReadonlyMap<string, PaneLocation<TData>>,
	unmountWhenHidden: (pane: PaneNode<TData>) => boolean
): ReadonlySet<string> {
	const mounted = [...locations.values()].filter(
		(location) => isPaneShown(location) || !unmountWhenHidden(location.node)
	);
	return new Set(mounted.map(({ node }) => node.id));
}

function isPaneShown<TData>({ node, stack }: PaneLocation<TData>): boolean {
	return stack === undefined || stack.activeId === node.id;
}

function showValidPane<TData>(stack: StackNode<TData>): StackNode<TData> {
	const shownId = findShownPaneId(stack);
	return shownId === undefined || shownId === stack.activeId
		? stack
		: { ...stack, activeId: shownId };
}
