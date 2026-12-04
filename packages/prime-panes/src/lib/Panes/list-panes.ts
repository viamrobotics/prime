import type { LayoutNode, PaneNode, StackNode } from '../layout.ts';
import { listChildren, isSlot, type Slot } from '../node-kind.ts';

export function listSlots<TData>(root: LayoutNode<TData> | undefined): Slot<TData>[] {
	if (!root) return [];
	if (isSlot(root)) return [root];
	return listChildren(root).flatMap((child) => listSlots(child));
}

export function listStacks<TData>(root: LayoutNode<TData> | undefined): StackNode<TData>[] {
	return listSlots(root).filter(isStackNode);
}

export function listPanes<TData>(root: LayoutNode<TData> | undefined): PaneNode<TData>[] {
	if (!root) return [];
	if (root.type === 'pane') return [root];
	return listChildren(root).flatMap((child) => listPanes(child));
}

export function findPane<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string
): PaneNode<TData> | undefined {
	return listPanes(root).find((pane) => pane.id === paneId);
}

export function findStack<TData>(
	root: LayoutNode<TData> | undefined,
	stackId: string
): StackNode<TData> | undefined {
	return listStacks(root).find((stack) => stack.id === stackId);
}

export function findStackHolding<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string
): StackNode<TData> | undefined {
	return listStacks(root).find((stack) => stack.panes.some((pane) => pane.id === paneId));
}

function isStackNode<TData>(slot: Slot<TData>): slot is StackNode<TData> {
	return slot.type === 'stack';
}
