import { describe, expect, it } from 'vitest';

import { movePane } from '../tree.ts';
import {
	cameraPane,
	camera2Pane,
	createLayout,
	createStackLayout,
	deepFreeze,
	expectSplit,
	ids,
	buildPane,
	sensorPane,
	soloPane,
	buildSplit,
	stackIds,
	tabA1,
	tabA2,
	tabA3,
	tabB1,
	tabB2,
	tabStackB,
	timeSeriesPane
} from '../../../test/layouts.ts';

import type { LayoutNode, PaneNode, SplitDirection, SplitKey, StackNode } from '../layout.ts';
import type { PaneData } from '../../../test/layouts.ts';

const NEW_SPLIT_ID = 'new-split';

const lowerSplit = buildSplit(ids.lowerSplit, 'column', 0.5, sensorPane, camera2Pane);

function buildStackA(panes: PaneNode<PaneData>[], activeId: string): StackNode<PaneData> {
	return { type: 'stack', id: stackIds.stackA, panes, activeId };
}

describe('movePane', () => {
	it('returns undefined for an undefined root', () => {
		const root = undefined;

		const result = movePane<PaneData>(root, ids.mycam, ids.mysensor, 'row', 'first', NEW_SPLIT_ID);

		expect(result).toBeUndefined();
	});

	it.each([
		{ name: 'the moved id names no node', paneId: 'missing', targetId: stackIds.solo },
		{ name: 'the target id names no node', paneId: stackIds.solo, targetId: 'missing' },
		{ name: 'the moved id names a split', paneId: stackIds.sideSplit, targetId: stackIds.solo },
		{ name: 'the target id names a split', paneId: stackIds.solo, targetId: stackIds.sideSplit },
		{ name: 'the moved id names a stack', paneId: stackIds.stackA, targetId: stackIds.solo },
		{ name: 'the target id names a stack', paneId: stackIds.solo, targetId: stackIds.stackA },
		{ name: 'the ids are equal', paneId: stackIds.solo, targetId: stackIds.solo }
	])('returns the same root when $name', ({ paneId, targetId }) => {
		const root = createStackLayout();

		const result = movePane(root, paneId, targetId, 'row', 'first', NEW_SPLIT_ID);

		expect(result).toBe(root);
	});

	it.each<{
		direction: SplitDirection;
		key: SplitKey;
		first: LayoutNode<PaneData>;
		second: LayoutNode<PaneData>;
	}>([
		{ direction: 'row', key: 'first', first: timeSeriesPane, second: cameraPane },
		{ direction: 'column', key: 'second', first: cameraPane, second: timeSeriesPane }
	])(
		'moves a pane into a new $direction split with the moved pane in $key',
		({ direction, key, first, second }) => {
			const root = createLayout();

			const result = movePane(root, ids.mytimeseries, ids.mycam, direction, key, NEW_SPLIT_ID);

			expect(result).toEqual(
				buildSplit(
					ids.rootSplit,
					'column',
					0.3,
					buildSplit(NEW_SPLIT_ID, direction, 0.5, first, second),
					lowerSplit
				)
			);
		}
	);

	it('collapses the root when the moved pane is a child of the root', () => {
		const root = createLayout();

		const result = movePane(root, ids.mycam, ids.mytimeseries, 'row', 'second', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				ids.innerSplit,
				'row',
				0.6,
				buildSplit(NEW_SPLIT_ID, 'row', 0.5, timeSeriesPane, cameraPane),
				lowerSplit
			)
		);
	});

	it('moves onto the sibling after the parent split collapses', () => {
		const root = createLayout();

		const result = movePane(root, ids.mysensor, ids.mycam2, 'column', 'second', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				ids.rootSplit,
				'column',
				0.3,
				cameraPane,
				buildSplit(
					ids.innerSplit,
					'row',
					0.6,
					timeSeriesPane,
					buildSplit(NEW_SPLIT_ID, 'column', 0.5, camera2Pane, sensorPane)
				)
			)
		);
	});

	it('makes a two-pane tree a new split when a pane moves onto its sibling', () => {
		const root = buildSplit('pair', 'row', 0.2, buildPane('a', 'a'), buildPane('b', 'b'));

		const result = movePane(root, 'a', 'b', 'column', 'second', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(NEW_SPLIT_ID, 'column', 0.5, buildPane('b', 'b'), buildPane('a', 'a'))
		);
	});

	it('keeps the reference of every subtree off the changed paths', () => {
		const root = expectSplit(createLayout());

		const moved = expectSplit(
			movePane(root, ids.mytimeseries, ids.mycam, 'row', 'first', NEW_SPLIT_ID)
		);

		expect(moved).not.toBe(root);
		expect(moved.second).toBe(expectSplit(root.second).second);
		expect(expectSplit(moved.first).second).toBe(root.first);
	});

	it.each([
		{ name: 'a plain pane', create: createLayout, paneId: ids.mysensor, targetId: ids.mycam },
		{
			name: 'a stacked pane beside a stack-mate',
			create: createStackLayout,
			paneId: stackIds.tabA1,
			targetId: stackIds.tabA3
		},
		{
			name: 'a plain pane beside a stacked pane',
			create: createStackLayout,
			paneId: stackIds.solo,
			targetId: stackIds.tabB1
		}
	])('leaves a deep-frozen input unchanged moving $name', ({ create, paneId, targetId }) => {
		const root = deepFreeze(create());
		const before = structuredClone(root);

		const result = movePane(root, paneId, targetId, 'row', 'first', NEW_SPLIT_ID);

		expect(root).toEqual(before);
		expect(result).not.toBe(root);
	});
});

describe('movePane with stacks', () => {
	it('moves a plain pane beside the whole stack of a stacked target', () => {
		const root = createStackLayout();

		const result = movePane(root, stackIds.solo, stackIds.tabA3, 'column', 'first', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				stackIds.rootSplit,
				'row',
				0.6,
				buildSplit(
					NEW_SPLIT_ID,
					'column',
					0.5,
					soloPane,
					buildStackA([tabA1, tabA2, tabA3], stackIds.tabA2)
				),
				tabStackB
			)
		);
	});

	it('moves the active stacked pane out and makes the next pane active', () => {
		const root = createStackLayout();

		const result = movePane(root, stackIds.tabA2, stackIds.solo, 'row', 'second', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				stackIds.rootSplit,
				'row',
				0.6,
				buildStackA([tabA1, tabA3], stackIds.tabA3),
				buildSplit(
					stackIds.sideSplit,
					'column',
					0.4,
					buildSplit(NEW_SPLIT_ID, 'row', 0.5, soloPane, tabA2),
					tabStackB
				)
			)
		);
	});

	it('takes a stacked pane out of its stack when placed beside a stack-mate', () => {
		const root = createStackLayout();

		const result = movePane(root, stackIds.tabA1, stackIds.tabA3, 'row', 'first', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				stackIds.rootSplit,
				'row',
				0.6,
				buildSplit(NEW_SPLIT_ID, 'row', 0.5, tabA1, buildStackA([tabA2, tabA3], stackIds.tabA2)),
				buildSplit(stackIds.sideSplit, 'column', 0.4, soloPane, tabStackB)
			)
		);
	});

	it('collapses a stack left with one pane when the other pane moves beside it', () => {
		const root = createStackLayout();

		const result = movePane(root, stackIds.tabB2, stackIds.tabB1, 'row', 'second', NEW_SPLIT_ID);

		expect(result).toEqual(
			buildSplit(
				stackIds.rootSplit,
				'row',
				0.6,
				buildStackA([tabA1, tabA2, tabA3], stackIds.tabA2),
				buildSplit(
					stackIds.sideSplit,
					'column',
					0.4,
					soloPane,
					buildSplit(NEW_SPLIT_ID, 'row', 0.5, tabB1, tabB2)
				)
			)
		);
	});
});
