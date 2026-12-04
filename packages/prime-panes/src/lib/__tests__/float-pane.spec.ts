import { describe, expect, it } from 'vitest';

import { moveStack, movePane, stackPanes, swapPanes } from '../tree.ts';
import { floatPane, floatStack } from '../FloatPanes/float-tree.ts';
import {
	cameraPane,
	camera2Pane,
	createFloatLayout,
	createLayout,
	createStackLayout,
	deepFreeze,
	expectFloat,
	expectSplit,
	floatIds,
	ids,
	buildLabeledPane,
	sensorPane,
	soloPane,
	buildSplit,
	buildStack,
	stackIds,
	tabA1,
	tabA2,
	tabA3,
	tabB1,
	tabB2,
	tabStackA,
	tabStackB,
	timeSeriesPane
} from '../../../test/layouts.ts';

import type { FloatEntry, LayoutNode } from '../layout.ts';
import type { PaneData } from '../../../test/layouts.ts';

const FLOAT_RECT = { x: 10, y: 20, width: 300, height: 200 };
const ENTRY_ID = 'new-entry';
const FLOAT_ID = 'new-float';

const lowerSplit = buildSplit(ids.lowerSplit, 'column', 0.5, sensorPane, camera2Pane);
const innerSplit = buildSplit(ids.innerSplit, 'row', 0.6, timeSeriesPane, lowerSplit);

const baseLeft = buildLabeledPane(floatIds.baseLeft);
const baseRight = buildLabeledPane(floatIds.baseRight);
const paneA = buildLabeledPane(floatIds.paneA);
const paneB = buildLabeledPane(floatIds.paneB);
const entryA: FloatEntry<PaneData> = {
	id: floatIds.entryA,
	rect: { x: 0, y: 0, width: 100, height: 80 },
	content: paneA
};

const entryB: FloatEntry<PaneData> = {
	id: floatIds.entryB,
	rect: { x: 50, y: 50, width: 120, height: 90 },
	content: paneB
};

const entryStack = buildStack('stk', [buildLabeledPane('t1'), buildLabeledPane('t2')], 't1');

function buildNewEntry(content: LayoutNode<PaneData>): FloatEntry<PaneData> {
	return { id: ENTRY_ID, rect: FLOAT_RECT, content };
}

describe.each([
	{
		name: 'floatPane',
		run: (root: LayoutNode<PaneData> | undefined, id: string, hostId?: string) =>
			floatPane(root, id, FLOAT_RECT, ENTRY_ID, FLOAT_ID, hostId),
		sourceId: stackIds.solo,
		wrapped: buildSplit(stackIds.rootSplit, 'row', 0.6, tabStackA, {
			type: 'float',
			id: FLOAT_ID,
			base: tabStackB,
			floats: [buildNewEntry(soloPane)]
		})
	},
	{
		name: 'floatStack',
		run: (root: LayoutNode<PaneData> | undefined, id: string, hostId?: string) =>
			floatStack(root, id, FLOAT_RECT, ENTRY_ID, FLOAT_ID, hostId),
		sourceId: stackIds.stackA,
		wrapped: buildSplit(stackIds.sideSplit, 'column', 0.4, soloPane, {
			type: 'float',
			id: FLOAT_ID,
			base: tabStackB,
			floats: [buildNewEntry(tabStackA)]
		})
	}
])('$name shared rules', ({ run, sourceId, wrapped }) => {
	it('returns undefined for an undefined root', () => {
		const root = undefined;

		const result = run(root, sourceId);

		expect(result).toBeUndefined();
	});

	it('returns the same root when the source id names no node', () => {
		const root = deepFreeze(createStackLayout());

		const result = run(root, 'missing');

		expect(result).toBe(root);
	});

	it('returns the same root when the host names no node', () => {
		const root = deepFreeze(createStackLayout());

		const result = run(root, sourceId, 'missing');

		expect(result).toBe(root);
	});

	it('returns the same root when the host is the source', () => {
		const root = deepFreeze(createStackLayout());

		const result = run(root, sourceId, sourceId);

		expect(result).toBe(root);
	});

	it('wraps a host that is not a float node in a new float node with the entry', () => {
		const root = deepFreeze(createStackLayout());

		const result = run(root, sourceId, stackIds.stackB);

		expect(result).toEqual(wrapped);
	});
});

describe('floatPane', () => {
	it.each([
		{ name: 'a split', id: ids.rootSplit },
		{ name: 'a stack', id: stackIds.stackA }
	])('returns the same root when the source is $name', ({ id }) => {
		const root = deepFreeze(createStackLayout());

		const result = floatPane(root, id, FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toBe(root);
	});

	it('wraps the root by default and the root collapses around the removed pane', () => {
		const root = deepFreeze(createLayout());

		const result = floatPane(root, ids.mycam, FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toEqual({
			type: 'float',
			id: FLOAT_ID,
			base: innerSplit,
			floats: [buildNewEntry(cameraPane)]
		});
	});

	it('stores the rect as given, never clamped', () => {
		const outOfBoundsRect = { x: -50, y: 99999, width: 0, height: -3 };

		const result = expectFloat(
			floatPane(createLayout(), ids.mycam, outOfBoundsRect, ENTRY_ID, FLOAT_ID)
		);

		expect(result.floats[0]!.rect).toEqual(outOfBoundsRect);
	});

	it('wraps a non-ancestor host and collapses the source parent', () => {
		const root = deepFreeze(createLayout());

		const result = floatPane(root, ids.mycam, FLOAT_RECT, ENTRY_ID, FLOAT_ID, ids.mysensor);

		expect(result).toEqual(
			buildSplit(
				ids.innerSplit,
				'row',
				0.6,
				timeSeriesPane,
				buildSplit(
					ids.lowerSplit,
					'column',
					0.5,
					{
						type: 'float',
						id: FLOAT_ID,
						base: sensorPane,
						floats: [buildNewEntry(cameraPane)]
					},
					camera2Pane
				)
			)
		);
	});

	it('removes a stacked pane from its stack and collapses a stack left with one pane', () => {
		const root = deepFreeze(createStackLayout());

		const result = floatPane(root, stackIds.tabB1, FLOAT_RECT, ENTRY_ID, FLOAT_ID, stackIds.solo);

		expect(result).toEqual(
			buildSplit(
				stackIds.rootSplit,
				'row',
				0.6,
				tabStackA,
				buildSplit(
					stackIds.sideSplit,
					'column',
					0.4,
					{ type: 'float', id: FLOAT_ID, base: soloPane, floats: [buildNewEntry(tabB1)] },
					tabB2
				)
			)
		);
	});

	it('keeps the stack and its active pane when it keeps two or more panes', () => {
		const root = deepFreeze(createStackLayout());

		const result = expectSplit(
			floatPane(root, stackIds.tabA3, FLOAT_RECT, ENTRY_ID, FLOAT_ID, stackIds.solo)
		);

		expect(result.first).toEqual(buildStack(stackIds.stackA, [tabA1, tabA2], stackIds.tabA2));
	});

	it('takes a pane out of a stack that is the host, and what remains is the host', () => {
		const root = deepFreeze(createStackLayout());

		const result = expectSplit(
			floatPane(root, stackIds.tabA1, FLOAT_RECT, ENTRY_ID, FLOAT_ID, stackIds.stackA)
		);

		expect(result.first).toEqual({
			type: 'float',
			id: FLOAT_ID,
			base: buildStack(stackIds.stackA, [tabA2, tabA3], stackIds.tabA2),
			floats: [buildNewEntry(tabA1)]
		});
	});

	it('collapses a host stack left with one pane to that pane', () => {
		const root = deepFreeze(createStackLayout());

		const result = expectSplit(
			floatPane(root, stackIds.tabB1, FLOAT_RECT, ENTRY_ID, FLOAT_ID, stackIds.stackB)
		);

		expect(expectSplit(result.second).second).toEqual({
			type: 'float',
			id: FLOAT_ID,
			base: tabB2,
			floats: [buildNewEntry(tabB1)]
		});
	});

	it.each([
		{ name: 'named', hostId: floatIds.float },
		{ name: 'the default root', hostId: undefined }
	])(
		'adds an entry at the end of a float node host that is $name and keeps its id',
		({ hostId }) => {
			const root = deepFreeze(createFloatLayout());

			const result = floatPane(root, floatIds.baseLeft, FLOAT_RECT, ENTRY_ID, FLOAT_ID, hostId);

			expect(result).toEqual({
				type: 'float',
				id: floatIds.float,
				base: baseRight,
				floats: [entryA, entryB, buildNewEntry(baseLeft)]
			});
		}
	);

	it.each([
		{ name: 'the default root', hostId: undefined },
		{ name: 'named', hostId: floatIds.float }
	])(
		'returns the same root when the pane is already the whole content of an entry of the host that is $name',
		({ hostId }) => {
			const root = deepFreeze(createFloatLayout());

			const result = floatPane(root, floatIds.paneA, FLOAT_RECT, ENTRY_ID, FLOAT_ID, hostId);

			expect(result).toBe(root);
		}
	);

	it('moves an entry pane to another host and drops the emptied entry', () => {
		const root = deepFreeze(createFloatLayout());

		const result = floatPane(
			root,
			floatIds.paneA,
			FLOAT_RECT,
			ENTRY_ID,
			FLOAT_ID,
			floatIds.baseRight
		);

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			base: buildSplit(floatIds.base, 'row', 0.5, baseLeft, {
				type: 'float',
				id: FLOAT_ID,
				base: baseRight,
				floats: [buildNewEntry(paneA)]
			}),
			floats: [entryB]
		});
	});

	it('wraps an entry content in a float node nested in the entry', () => {
		const root = deepFreeze(createFloatLayout());

		const result = floatPane(
			root,
			floatIds.baseLeft,
			FLOAT_RECT,
			ENTRY_ID,
			FLOAT_ID,
			floatIds.paneA
		);

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			base: baseRight,
			floats: [
				{
					...entryA,
					content: { type: 'float', id: FLOAT_ID, base: paneA, floats: [buildNewEntry(baseLeft)] }
				},
				entryB
			]
		});
	});

	it('adds an entry to a nested float node found by id', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: floatIds.float,
			base: baseRight,
			floats: [
				{
					...entryA,
					content: { type: 'float', id: FLOAT_ID, base: paneA, floats: [buildNewEntry(baseLeft)] }
				}
			]
		});

		const result = floatPane(
			root,
			floatIds.baseRight,
			FLOAT_RECT,
			'second-entry',
			'unused-float',
			FLOAT_ID
		);

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			floats: [
				{
					...entryA,
					content: {
						type: 'float',
						id: FLOAT_ID,
						base: paneA,
						floats: [
							buildNewEntry(baseLeft),
							{ id: 'second-entry', rect: FLOAT_RECT, content: baseRight }
						]
					}
				}
			]
		});
	});

	it('leaves a base-less float node when the base pane floats out of a float node with entries', () => {
		const entry = { id: 'e', rect: FLOAT_RECT, content: buildLabeledPane('p') };
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'f',
			base: buildLabeledPane('only-base'),
			floats: [entry]
		});

		const result = floatPane(root, 'only-base', FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toEqual({
			type: 'float',
			id: 'f',
			floats: [entry, buildNewEntry(buildLabeledPane('only-base'))]
		});
	});

	it('floats a pane that is the whole content of an entry of an inner float node over the outer host', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'outer',
			base: buildLabeledPane('outer-base'),
			floats: [
				{
					id: 'holder',
					rect: FLOAT_RECT,
					content: {
						type: 'float',
						id: 'inner',
						base: buildLabeledPane('inner-base'),
						floats: [{ id: 'inner-entry', rect: FLOAT_RECT, content: buildLabeledPane('x') }]
					}
				}
			]
		});

		const result = floatPane(root, 'x', FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toEqual({
			type: 'float',
			id: 'outer',
			base: buildLabeledPane('outer-base'),
			floats: [
				{ id: 'holder', rect: FLOAT_RECT, content: buildLabeledPane('inner-base') },
				buildNewEntry(buildLabeledPane('x'))
			]
		});
	});

	it('floats the pane into a new base-less float node holding the entry when nothing of the host remains', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'host',
			floats: [
				{
					id: 'host-entry',
					rect: FLOAT_RECT,
					content: {
						type: 'float',
						id: 'inner',
						floats: [{ id: 'inner-entry', rect: FLOAT_RECT, content: buildLabeledPane('x') }]
					}
				}
			]
		});

		const result = floatPane(root, 'x', FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toEqual({
			type: 'float',
			id: FLOAT_ID,
			floats: [buildNewEntry(buildLabeledPane('x'))]
		});
	});
});

describe('floatStack', () => {
	it.each([
		{ name: 'a pane', id: stackIds.solo },
		{ name: 'a stacked pane', id: stackIds.tabA1 }
	])('returns the same root when the source is $name', ({ id }) => {
		const root = deepFreeze(createStackLayout());

		const result = floatStack(root, id, FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toBe(root);
	});

	it('returns the same root when the host is a pane inside the stack', () => {
		const root = deepFreeze(createStackLayout());

		const result = floatStack(
			root,
			stackIds.stackA,
			FLOAT_RECT,
			ENTRY_ID,
			FLOAT_ID,
			stackIds.tabA3
		);

		expect(result).toBe(root);
	});

	it('floats the whole stack over the root by default', () => {
		const root = deepFreeze(createStackLayout());

		const result = floatStack(root, stackIds.stackA, FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toEqual({
			type: 'float',
			id: FLOAT_ID,
			base: buildSplit(stackIds.sideSplit, 'column', 0.4, soloPane, tabStackB),
			floats: [buildNewEntry(tabStackA)]
		});
	});

	it('returns the same root when the stack is already the whole content of an entry of the host', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'f',
			base: buildLabeledPane('b'),
			floats: [{ id: 'e', rect: FLOAT_RECT, content: entryStack }]
		});

		const result = floatStack(root, 'stk', FLOAT_RECT, ENTRY_ID, FLOAT_ID);

		expect(result).toBe(root);
	});

	it('adds the stack as an entry of a float node host', () => {
		const entry = { id: 'e', rect: FLOAT_RECT, content: buildLabeledPane('p') };
		const root = deepFreeze(
			buildSplit('outer', 'row', 0.5, entryStack, {
				type: 'float',
				id: 'f',
				base: buildLabeledPane('b'),
				floats: [entry]
			})
		);

		const result = floatStack(root, 'stk', FLOAT_RECT, ENTRY_ID, FLOAT_ID, 'f');

		expect(result).toEqual({
			type: 'float',
			id: 'f',
			base: buildLabeledPane('b'),
			floats: [entry, buildNewEntry(entryStack)]
		});
	});
});

describe('docking out of an entry', () => {
	it('movePane docks an entry pane beside a base pane and drops the emptied entry', () => {
		const root = deepFreeze(createFloatLayout());

		const result = movePane(root, floatIds.paneA, floatIds.baseRight, 'column', 'first', 's');

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			base: buildSplit(
				floatIds.base,
				'row',
				0.5,
				baseLeft,
				buildSplit('s', 'column', 0.5, paneA, baseRight)
			),
			floats: [entryB]
		});
	});

	it('movePane collapses the float node when the last entry docks', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'f',
			base: buildLabeledPane('b'),
			floats: [{ id: 'e', rect: FLOAT_RECT, content: buildLabeledPane('p') }]
		});

		const result = movePane(root, 'p', 'b', 'row', 'second', 's');

		expect(result).toEqual(
			buildSplit('s', 'row', 0.5, buildLabeledPane('b'), buildLabeledPane('p'))
		);
	});

	it('stackPanes docks an entry pane into a stack with a base pane and drops the entry', () => {
		const root = deepFreeze(createFloatLayout());

		const result = stackPanes(root, floatIds.baseLeft, floatIds.paneB, 'new-stack');

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			base: buildSplit(
				floatIds.base,
				'row',
				0.5,
				buildStack('new-stack', [baseLeft, paneB], floatIds.paneB),
				baseRight
			),
			floats: [entryA]
		});
	});

	it('swapPanes exchanges an entry pane with a base pane and keeps the entry', () => {
		const root = deepFreeze(createFloatLayout());

		const result = swapPanes(root, floatIds.paneA, floatIds.baseLeft);

		expect(result).toEqual({
			type: 'float',
			id: floatIds.float,
			base: buildSplit(floatIds.base, 'row', 0.5, paneA, baseRight),
			floats: [{ ...entryA, content: baseLeft }, entryB]
		});
	});

	it('moveStack docks an entry stack beside a base pane and drops the emptied entry', () => {
		const root = deepFreeze<LayoutNode<PaneData>>({
			type: 'float',
			id: 'f',
			base: buildLabeledPane('b'),
			floats: [{ id: 'e', rect: FLOAT_RECT, content: entryStack }]
		});

		const result = moveStack(root, 'stk', 'b', 'row', 'first', 's');

		expect(result).toEqual(buildSplit('s', 'row', 0.5, entryStack, buildLabeledPane('b')));
	});
});
