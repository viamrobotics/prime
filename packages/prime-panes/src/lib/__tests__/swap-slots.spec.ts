import { describe, expect, it } from 'vitest';

import { swapSlots } from '../tree.ts';
import {
	createStackLayout,
	deepFreeze,
	buildPane,
	soloPane,
	buildSplit,
	buildStackLayout,
	stackIds,
	tabStackA,
	tabStackB
} from '../../../test/layouts.ts';

import type { PaneData } from '../../../test/layouts.ts';

describe('swapSlots', () => {
	it('returns undefined for an undefined root', () => {
		const root = undefined;

		const result = swapSlots<PaneData>(root, stackIds.stackA, stackIds.solo);

		expect(result).toBeUndefined();
	});

	it.each([
		{ name: 'the first id names nothing', first: 'missing', second: stackIds.solo },
		{ name: 'the second id names nothing', first: stackIds.stackA, second: 'missing' },
		{ name: 'the first id names a split', first: stackIds.sideSplit, second: stackIds.solo },
		{ name: 'the second id names a split', first: stackIds.solo, second: stackIds.rootSplit },
		{ name: 'one stack is named twice', first: stackIds.stackA, second: stackIds.stackA },
		{ name: 'two panes share a stack', first: stackIds.tabA1, second: stackIds.tabA3 },
		{ name: 'a pane and its own stack are named', first: stackIds.tabA2, second: stackIds.stackA },
		{ name: 'a stack and its own pane are named', first: stackIds.stackA, second: stackIds.tabA2 },
		{ name: 'an unstacked pane is named twice', first: stackIds.solo, second: stackIds.solo }
	])('returns the same root when $name', ({ first, second }) => {
		const root = createStackLayout();

		const result = swapSlots(root, first, second);

		expect(result).toBe(root);
	});

	it('trades the places of two unstacked panes', () => {
		const root = buildSplit(
			'plain-root',
			'row',
			0.25,
			buildPane('p1', 'p1'),
			buildPane('p2', 'p2')
		);

		const result = swapSlots(root, 'p1', 'p2');

		expect(result).toEqual(
			buildSplit('plain-root', 'row', 0.25, buildPane('p2', 'p2'), buildPane('p1', 'p1'))
		);
	});

	it.each([
		{ name: 'a stack and an unstacked pane', first: stackIds.stackA, second: stackIds.solo },
		{ name: 'an unstacked pane and a stack', first: stackIds.solo, second: stackIds.stackA },
		{ name: 'a stacked pane and an unstacked pane', first: stackIds.tabA1, second: stackIds.solo }
	])('moves the whole stack with its active pane when trading $name', ({ first, second }) => {
		const root = createStackLayout();

		const result = swapSlots(root, first, second);

		expect(result).toEqual(buildStackLayout(soloPane, tabStackA, tabStackB));
	});

	it.each([
		{
			name: 'two stacked panes of different stacks',
			first: stackIds.tabA1,
			second: stackIds.tabB2
		},
		{ name: 'a stack and a stacked pane', first: stackIds.stackA, second: stackIds.tabB2 },
		{ name: 'a stacked pane and a stack', first: stackIds.tabB2, second: stackIds.stackA }
	])('trades the two whole stacks for $name', ({ first, second }) => {
		const root = createStackLayout();

		const result = swapSlots(root, first, second);

		expect(result).toEqual(buildStackLayout(tabStackB, soloPane, tabStackA));
	});

	it.each([
		{ name: 'an unstacked pane and a stack', first: stackIds.solo, second: stackIds.stackA },
		{ name: 'two stacks', first: stackIds.tabA1, second: stackIds.tabB2 }
	])('leaves a deep-frozen input unchanged when trading $name', ({ first, second }) => {
		const root = deepFreeze(createStackLayout());
		const before = structuredClone(root);

		const result = swapSlots(root, first, second);

		expect(root).toEqual(before);
		expect(result).not.toBe(root);
	});
});
