import { describe, expect, it } from 'vitest';

import { addPaneToUpperRight } from '../tree.ts';
import {
	createLayout,
	createStackLayout,
	deepFreeze,
	expectSplit,
	expectStack,
	ids,
	buildPane,
	buildSplit
} from '../../../test/layouts.ts';

import type { FloatEntry, LayoutNode } from '../layout.ts';
import type { PaneData } from '../../../test/layouts.ts';

const newPane = buildPane('new', 'new');

const floatEntry: FloatEntry<PaneData> = {
	id: 'e',
	rect: { x: 0, y: 0, width: 10, height: 10 },
	content: buildPane('p', 'p')
};

describe('addPaneToUpperRight', () => {
	it('returns the new pane when the root is undefined', () => {
		const root = undefined;

		const result = addPaneToUpperRight<PaneData>(root, newPane, 'split-a');

		expect(result).toBe(newPane);
	});

	it('splits a single-pane root into a row with the new pane on the right', () => {
		const root = buildPane('zero', 'zero');

		const result = addPaneToUpperRight(root, newPane, 'split-a');

		expect(result).toEqual(buildSplit('split-a', 'row', 0.5, root, newPane));
	});

	it('splits a stack root into a row with the new pane beside the whole stack', () => {
		const root = expectStack(expectSplit(createStackLayout()).first);

		const result = addPaneToUpperRight(root, newPane, 'split-a');

		expect(result).toEqual(buildSplit('split-a', 'row', 0.5, root, newPane));
	});

	it('builds the four-pane layout the app builds from an empty workspace', () => {
		const root = buildSplit(
			'split-1',
			'row',
			0.5,
			buildPane('p0', 'p0'),
			buildSplit('split-2', 'column', 0.5, buildPane('p2', 'p2'), buildPane('p1', 'p1'))
		);

		const result = addPaneToUpperRight(root, buildPane('p3', 'p3'), 'split-3');

		expect(result).toEqual(
			buildSplit(
				'split-1',
				'row',
				0.5,
				buildPane('p0', 'p0'),
				buildSplit(
					'split-2',
					'column',
					0.5,
					buildSplit('split-3', 'row', 0.5, buildPane('p2', 'p2'), buildPane('p3', 'p3')),
					buildPane('p1', 'p1')
				)
			)
		);
	});

	it('splits mycam in the nested fixture, placing the new pane to its right', () => {
		const root = createLayout();

		const result = expectSplit(addPaneToUpperRight(root, newPane, 'split-a'));

		expect(result.id).toBe(ids.rootSplit);
		expect(result.first).toEqual(
			buildSplit('split-a', 'row', 0.5, buildPane(ids.mycam, 'Camera'), newPane)
		);
	});

	it('puts the new pane above when the found pane sits in a row split', () => {
		const root = buildSplit('pair', 'row', 0.4, buildPane('a', 'a'), buildPane('b', 'b'));

		const result = addPaneToUpperRight(root, newPane, 'split-a');

		expect(result).toEqual(
			buildSplit(
				'pair',
				'row',
				0.4,
				buildPane('a', 'a'),
				buildSplit('split-a', 'column', 0.5, newPane, buildPane('b', 'b'))
			)
		);
	});

	it('keeps the reference of every subtree off the path', () => {
		const root = expectSplit(createLayout());

		const result = expectSplit(addPaneToUpperRight(root, newPane, 'split-a'));

		expect(result).not.toBe(root);
		expect(result.second).toBe(root.second);
	});

	it.each([
		{ name: 'a pane layout', create: createLayout },
		{ name: 'a stack layout', create: createStackLayout }
	])('leaves a deep-frozen input of $name unchanged', ({ create }) => {
		const root = deepFreeze(create());
		const before = structuredClone(root);

		const result = addPaneToUpperRight(root, newPane, 'split-a');

		expect(root).toEqual(before);
		expect(result).not.toBe(root);
	});
});

describe('addPaneToUpperRight with stacks', () => {
	it('stops at a stack and places the new pane beside the whole stack', () => {
		const stackRoot = expectSplit(createStackLayout());
		const root = { ...stackRoot, direction: 'column' as const };

		const result = expectSplit(addPaneToUpperRight(root, newPane, 'split-a'));

		expect(result.first).toEqual(buildSplit('split-a', 'row', 0.5, stackRoot.first, newPane));
		expect(result.second).toBe(root.second);
	});

	it('places the new pane above a stack whose parent is a row split', () => {
		const stack = expectStack(expectSplit(createStackLayout()).first);
		const left = buildPane('left', 'left');
		const root = buildSplit('row-split', 'row', 0.5, left, stack);

		const result = addPaneToUpperRight(root, newPane, 'split-a');

		expect(result).toEqual(
			buildSplit(
				'row-split',
				'row',
				0.5,
				left,
				buildSplit('split-a', 'column', 0.5, newPane, stack)
			)
		);
	});
});

describe('addPaneToUpperRight with float nodes', () => {
	it('makes the new pane the base of a float node root with no base', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({ type: 'float', id: 'f', floats: [floatEntry] });

		const result = addPaneToUpperRight(root, newPane, 'new-split');

		expect(result).toEqual({ type: 'float', id: 'f', base: newPane, floats: [floatEntry] });
	});

	it('makes the new pane the base of a base-less float node reached through a split', () => {
		const left = buildPane('left', 'left');
		const root = deepFreeze(
			buildSplit('s', 'row', 0.5, left, { type: 'float', id: 'f', floats: [floatEntry] })
		);

		const result = addPaneToUpperRight(root, newPane, 'new-split');

		expect(result).toEqual(
			buildSplit('s', 'row', 0.5, left, {
				type: 'float',
				id: 'f',
				base: newPane,
				floats: [floatEntry]
			})
		);
	});

	it('adds beside the base pane of a float node with a base, to its right', () => {
		const base = buildPane('b', 'b');
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'f',
			base,
			floats: [floatEntry]
		});

		const result = addPaneToUpperRight(root, newPane, 'new-split');

		expect(result).toEqual({
			type: 'float',
			id: 'f',
			base: buildSplit('new-split', 'row', 0.5, base, newPane),
			floats: [floatEntry]
		});
	});
});
