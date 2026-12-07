import type { StackNode } from '../layout.ts';
import type { Slot } from '../node-kind.ts';

/**
 * Falls back to the first pane when `activeId` names none, so a stale layout still renders and
 * selecting a tab repairs it.
 */
export function findShownPaneId<TData>(stack: StackNode<TData>): string | undefined {
	const isActiveIdValid = stack.panes.some((pane) => pane.id === stack.activeId);
	return isActiveIdValid ? stack.activeId : stack.panes[0]?.id;
}

export function findSlotShownPaneId<TData>(slot: Slot<TData>): string | undefined {
	switch (slot.type) {
		case 'stack':
			return findShownPaneId(slot);
		case 'pane':
			return slot.id;
		default:
			return slot satisfies never;
	}
}
