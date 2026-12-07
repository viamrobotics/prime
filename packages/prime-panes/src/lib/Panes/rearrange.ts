import { regionToPlacement } from '../drop-region.ts';
import { floatPane, floatStack } from '../FloatPanes/float-tree.ts';
import type { FloatRect, LayoutNode } from '../layout.ts';
import { movePane, moveStack, reorderPane, selectPane, stackPanes, swapSlots } from '../tree.ts';

import type { DockSource, DragSource } from './drag-source.ts';
import type { DropTarget } from './drop-target.ts';
import { createNodeId } from './node-id.ts';

/**
 * Applies a drop of `source` on `target`. A `stack` drop on the source itself reorders it and shows
 * it.
 */
export function rearrange<TData>(
	root: LayoutNode<TData>,
	source: DragSource,
	{ targetId, region, index }: DropTarget
): LayoutNode<TData> | undefined {
	if (region === 'stack' && targetId === source.id) {
		return selectPane(reorderPane(root, source.id, index ?? Infinity), source.id);
	}

	if (region === 'stack') return stackPanes(root, targetId, source.id, createNodeId(), index);
	if (region === 'center') return swapSlots(root, source.id, targetId);

	const { direction, key } = regionToPlacement(region);
	switch (source.type) {
		case 'stack':
			return moveStack(root, source.id, targetId, direction, key, createNodeId());
		case 'pane':
			return movePane(root, source.id, targetId, direction, key, createNodeId());
		case 'float':
			return root;
		default:
			return source satisfies never;
	}
}

export function floatDockSource<TData>(
	root: LayoutNode<TData>,
	source: DockSource,
	rect: FloatRect
): LayoutNode<TData> | undefined {
	switch (source.type) {
		case 'pane':
			return floatPane(root, source.id, rect, createNodeId(), createNodeId());
		case 'stack':
			return floatStack(root, source.id, rect, createNodeId(), createNodeId());
		default:
			return source satisfies never;
	}
}
