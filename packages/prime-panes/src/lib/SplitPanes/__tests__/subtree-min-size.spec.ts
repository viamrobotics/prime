import { describe, expect, it, vi } from 'vitest';

import { findNode } from '../../tree.ts';
import { computeSubtreeMinSize } from '../subtree-min-size.ts';
import {
	createLayout,
	createStackLayout,
	ids,
	buildPane,
	buildSplit,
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

function measurePane(node: PaneNode<PaneData>) {
	return SIZES[node.id] ?? { width: 5, height: 5 };
}

function findLayoutNode(root: LayoutNode<PaneData>, id: string): LayoutNode<PaneData> {
	const found = findNode(root, id);
	if (!found) throw new Error(`no node ${id}`);
	return found.node;
}

describe('computeSubtreeMinSize', () => {
	it('reads a pane width along a row and its height along a column', () => {
		const leaf = buildPane(ids.mycam, 'Camera');

		expect(computeSubtreeMinSize(leaf, 'row', measurePane)).toBe(100);
		expect(computeSubtreeMinSize(leaf, 'column', measurePane)).toBe(200);
	});

	it('adds the children of a split that runs along the direction', () => {
		const layout = createLayout();
		const lower = findLayoutNode(layout, ids.lowerSplit);

		expect(computeSubtreeMinSize(lower, 'column', measurePane)).toBe(70 + 80);
	});

	it('takes the larger child of a split that runs across the direction', () => {
		const layout = createLayout();
		const lower = findLayoutNode(layout, ids.lowerSplit);

		expect(computeSubtreeMinSize(lower, 'row', measurePane)).toBe(40);
	});

	it('folds a nested subtree along a direction', () => {
		const layout = createLayout();
		const inner = findLayoutNode(layout, ids.innerSplit);

		expect(computeSubtreeMinSize(inner, 'row', measurePane)).toBe(150 + 40);
		expect(computeSubtreeMinSize(inner, 'column', measurePane)).toBe(Math.max(50, 70 + 80));
	});

	it('takes the largest pane of a stack', () => {
		const layout = createStackLayout();
		const stack = findLayoutNode(layout, stackIds.stackA);

		expect(computeSubtreeMinSize(stack, 'row', measurePane)).toBe(90);
		expect(computeSubtreeMinSize(stack, 'column', measurePane)).toBe(95);
	});

	it('takes the base of a float node and ignores its windows', () => {
		const base = buildPane(ids.mycam, 'Camera');
		const float: LayoutNode<PaneData> = {
			type: 'float',
			id: 'float',
			base,
			floats: [
				{
					id: 'window',
					rect: { x: 0, y: 0, width: 300, height: 300 },
					content: buildPane(ids.mycam2, 'Camera 2')
				}
			]
		};

		expect(computeSubtreeMinSize(float, 'row', measurePane)).toBe(100);
	});

	it('is 0 for a float node with no base and for no node', () => {
		const float: LayoutNode<PaneData> = { type: 'float', id: 'float', floats: [] };

		expect(computeSubtreeMinSize(float, 'row', measurePane)).toBe(0);
		expect(computeSubtreeMinSize(undefined, 'row', measurePane)).toBe(0);
	});

	it('asks for every pane of the subtree once', () => {
		const layout = createLayout();
		const paneMinSize = vi.fn(measurePane);

		computeSubtreeMinSize(layout, 'row', paneMinSize);

		expect(paneMinSize).toHaveBeenCalledTimes(4);
	});

	it('works over a split built by hand', () => {
		const pair = buildSplit('pair', 'row', 0.5, buildPane('a', 'A'), buildPane('b', 'B'));

		expect(computeSubtreeMinSize(pair, 'row', () => ({ width: 25, height: 1 }))).toBe(50);
	});
});
