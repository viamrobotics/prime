import { describe, expect, it, vi } from 'vitest';

import { findNode } from '../../tree.ts';
import { subtreeMinSize } from '../subtree-min-size.ts';
import {
	createLayout,
	createStackLayout,
	ids,
	pane,
	split,
	stackIds
} from '../../../../test/layouts.ts';

import type { LayoutNode, PaneNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';

const SIZES: Record<string, { width: number; height: number }> = {
	[ids.mycam]: { width: 100, height: 200 },
	[ids.mytimeseries]: { width: 150, height: 50 },
	[ids.mysensor]: { width: 30, height: 70 },
	[ids.mycam2]: { width: 40, height: 80 },
	[stackIds.tabA1]: { width: 10, height: 10 },
	[stackIds.tabA2]: { width: 90, height: 20 },
	[stackIds.tabA3]: { width: 20, height: 95 },
	[stackIds.solo]: { width: 60, height: 60 }
};

const sizeOf = (node: PaneNode<PaneData>) => SIZES[node.id] ?? { width: 5, height: 5 };

const find = (root: LayoutNode<PaneData>, id: string): LayoutNode<PaneData> => {
	const found = findNode(root, id);
	if (!found) throw new Error(`no node ${id}`);
	return found.node;
};

describe('subtreeMinSize', () => {
	it('reads a pane width along a row and its height along a column', () => {
		const leaf = pane(ids.mycam, 'Camera');

		expect(subtreeMinSize(leaf, 'row', sizeOf)).toBe(100);
		expect(subtreeMinSize(leaf, 'column', sizeOf)).toBe(200);
	});

	it('adds the children of a split that runs along the direction', () => {
		const layout = createLayout();
		const lower = find(layout, ids.lowerSplit);

		expect(subtreeMinSize(lower, 'column', sizeOf)).toBe(70 + 80);
	});

	it('takes the larger child of a split that runs across the direction', () => {
		const layout = createLayout();
		const lower = find(layout, ids.lowerSplit);

		expect(subtreeMinSize(lower, 'row', sizeOf)).toBe(40);
	});

	it('folds a nested subtree along a direction', () => {
		const layout = createLayout();
		const inner = find(layout, ids.innerSplit);

		expect(subtreeMinSize(inner, 'row', sizeOf)).toBe(150 + 40);
		expect(subtreeMinSize(inner, 'column', sizeOf)).toBe(Math.max(50, 70 + 80));
	});

	it('takes the largest pane of a stack', () => {
		const layout = createStackLayout();
		const stack = find(layout, stackIds.stackA);

		expect(subtreeMinSize(stack, 'row', sizeOf)).toBe(90);
		expect(subtreeMinSize(stack, 'column', sizeOf)).toBe(95);
	});

	it('takes the base of a float node and ignores its windows', () => {
		const base = pane(ids.mycam, 'Camera');
		const float: LayoutNode<PaneData> = {
			type: 'float',
			id: 'float',
			base,
			floats: [
				{
					id: 'window',
					rect: { x: 0, y: 0, width: 300, height: 300 },
					content: pane(ids.mycam2, 'Camera 2')
				}
			]
		};

		expect(subtreeMinSize(float, 'row', sizeOf)).toBe(100);
	});

	it('is 0 for a float node with no base and for no node', () => {
		const float: LayoutNode<PaneData> = { type: 'float', id: 'float', floats: [] };

		expect(subtreeMinSize(float, 'row', sizeOf)).toBe(0);
		expect(subtreeMinSize(undefined, 'row', sizeOf)).toBe(0);
	});

	it('asks for every pane of the subtree once', () => {
		const layout = createLayout();
		const paneMinSize = vi.fn(sizeOf);

		subtreeMinSize(layout, 'row', paneMinSize);

		expect(paneMinSize).toHaveBeenCalledTimes(4);
	});

	it('works over a split built by hand', () => {
		const pair = split('pair', 'row', 0.5, pane('a', 'A'), pane('b', 'B'));

		expect(subtreeMinSize(pair, 'row', () => ({ width: 25, height: 1 }))).toBe(50);
	});
});
