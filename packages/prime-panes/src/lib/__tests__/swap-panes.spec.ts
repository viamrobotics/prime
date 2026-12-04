import { describe, expect, it } from 'vitest';

import { swapPanes } from '../tree.ts';
import {
	buildCameraLayout,
	cameraPane,
	camera2Pane,
	createLayout,
	createStackLayout,
	deepFreeze,
	expectSplit,
	ids,
	sensorPane,
	soloPane,
	buildStack,
	buildStackLayout,
	stackIds,
	tabA1,
	tabA2,
	tabA3,
	tabB1,
	tabB2,
	tabStackB,
	timeSeriesPane
} from '../../../test/layouts.ts';

import type { PaneData } from '../../../test/layouts.ts';

describe('swapPanes', () => {
	it('returns undefined for an undefined root', () => {
		const root = undefined;

		const result = swapPanes<PaneData>(root, ids.mycam, ids.mysensor);

		expect(result).toBeUndefined();
	});

	it.each([
		{
			name: 'the first id names no node',
			create: createLayout,
			first: 'missing',
			second: ids.mycam
		},
		{
			name: 'the second id names no node',
			create: createLayout,
			first: ids.mycam,
			second: 'missing'
		},
		{
			name: 'the first id names a split',
			create: createLayout,
			first: ids.innerSplit,
			second: ids.mycam
		},
		{
			name: 'the second id names a split',
			create: createLayout,
			first: ids.mycam,
			second: ids.rootSplit
		},
		{
			name: 'the first id names a stack',
			create: createStackLayout,
			first: stackIds.stackA,
			second: stackIds.solo
		},
		{
			name: 'the second id names a stack',
			create: createStackLayout,
			first: stackIds.solo,
			second: stackIds.stackB
		},
		{ name: 'the ids are equal', create: createLayout, first: ids.mycam, second: ids.mycam }
	])('returns the same root when $name', ({ create, first, second }) => {
		const root = create();

		const result = swapPanes(root, first, second);

		expect(result).toBe(root);
	});

	it('swaps two panes in different splits', () => {
		const root = createLayout();

		const result = swapPanes(root, ids.mycam, ids.mytimeseries);

		expect(result).toEqual(buildCameraLayout(timeSeriesPane, cameraPane, sensorPane, camera2Pane));
	});

	it('exchanges two children of the same split and keeps its ratio', () => {
		const root = createLayout();

		const result = swapPanes(root, ids.mysensor, ids.mycam2);

		expect(result).toEqual(buildCameraLayout(cameraPane, timeSeriesPane, camera2Pane, sensorPane));
	});

	it.each([
		{ first: ids.mycam, second: ids.mysensor },
		{ first: ids.mysensor, second: ids.mycam }
	])('gives the same result for ($first, $second) in either order', ({ first, second }) => {
		const root = createLayout();

		const result = swapPanes(root, first, second);

		expect(result).toEqual(buildCameraLayout(sensorPane, timeSeriesPane, cameraPane, camera2Pane));
	});

	it('keeps the reference of every subtree off the changed paths', () => {
		const root = expectSplit(createLayout());
		const inner = expectSplit(root.second);

		const swapped = expectSplit(swapPanes(root, ids.mycam, ids.mytimeseries));
		const swappedInner = expectSplit(swapped.second);

		expect(swappedInner.second).toBe(inner.second);
		expect(swapped.first).toBe(inner.first);
		expect(swappedInner.first).toBe(root.first);
	});

	it('copies only the splits on the path to the swapped panes', () => {
		const root = expectSplit(createLayout());

		const swapped = expectSplit(swapPanes(root, ids.mysensor, ids.mycam2));

		expect(swapped.first).toBe(root.first);
		expect(swapped.second).not.toBe(root.second);
	});

	it('swaps two panes of the same stack and keeps activeId on its position', () => {
		const root = createStackLayout();

		const result = swapPanes(root, stackIds.tabA1, stackIds.tabA2);

		expect(result).toEqual(
			buildStackLayout(
				buildStack(stackIds.stackA, [tabA2, tabA1, tabA3], stackIds.tabA1),
				soloPane,
				tabStackB
			)
		);
	});

	it('keeps activeId when the swapped panes are not in the shown position', () => {
		const root = createStackLayout();

		const result = swapPanes(root, stackIds.tabA1, stackIds.tabA3);

		expect(result).toEqual(
			buildStackLayout(
				buildStack(stackIds.stackA, [tabA3, tabA2, tabA1], stackIds.tabA2),
				soloPane,
				tabStackB
			)
		);
	});

	it('swaps a plain pane into a stack active position and shows it', () => {
		const root = createStackLayout();

		const result = swapPanes(root, stackIds.solo, stackIds.tabA2);

		expect(result).toEqual(
			buildStackLayout(
				buildStack(stackIds.stackA, [tabA1, soloPane, tabA3], stackIds.solo),
				tabA2,
				tabStackB
			)
		);
	});

	it('swaps a plain pane into an inactive stack position without changing the shown pane', () => {
		const root = createStackLayout();

		const result = swapPanes(root, stackIds.solo, stackIds.tabA3);

		expect(result).toEqual(
			buildStackLayout(
				buildStack(stackIds.stackA, [tabA1, tabA2, soloPane], stackIds.tabA2),
				tabA3,
				tabStackB
			)
		);
	});

	it('swaps panes between two stacks', () => {
		const root = createStackLayout();

		const result = swapPanes(root, stackIds.tabA1, stackIds.tabB1);

		expect(result).toEqual(
			buildStackLayout(
				buildStack(stackIds.stackA, [tabB1, tabA2, tabA3], stackIds.tabA2),
				soloPane,
				buildStack(stackIds.stackB, [tabA1, tabB2], stackIds.tabA1)
			)
		);
	});

	it.each([
		{ name: 'a plain pane', create: createLayout, first: ids.mycam, second: ids.mycam2 },
		{
			name: 'a plain pane with a stacked pane',
			create: createStackLayout,
			first: stackIds.solo,
			second: stackIds.tabA2
		},
		{
			name: 'two panes of one stack',
			create: createStackLayout,
			first: stackIds.tabA1,
			second: stackIds.tabA2
		}
	])('leaves a deep-frozen input unchanged when swapping $name', ({ create, first, second }) => {
		const root = deepFreeze(create());
		const before = structuredClone(root);

		const result = swapPanes(root, first, second);

		expect(root).toEqual(before);
		expect(result).not.toBe(root);
	});
});
