import { describe, expect, it } from 'vitest';

import { stackPanes } from '../tree.ts';
import {
	cameraPane,
	camera2Pane,
	createLayout,
	createStackLayout,
	deepFreeze,
	ids,
	sensorPane,
	soloPane,
	buildSplit,
	buildStack,
	buildStackRoot,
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

import type { LayoutNode } from '../layout.ts';
import type { PaneData } from '../../../test/layouts.ts';

const NEW_STACK_ID = 'new-stack';

function buildCameraRoot(camera: LayoutNode<PaneData>, innerSplit: LayoutNode<PaneData>) {
	return buildSplit(ids.rootSplit, 'column', 0.3, camera, innerSplit);
}

describe('stackPanes', () => {
	it('returns undefined for an undefined root', () => {
		const root = undefined;

		const result = stackPanes<PaneData>(root, stackIds.solo, stackIds.tabA1, NEW_STACK_ID);

		expect(result).toBeUndefined();
	});

	it.each([
		{ name: 'the target names no node', target: 'missing', source: stackIds.solo },
		{ name: 'the target names a stack', target: stackIds.stackA, source: stackIds.solo },
		{ name: 'the target names a split', target: stackIds.sideSplit, source: stackIds.solo },
		{ name: 'the source names no node', target: stackIds.solo, source: 'missing' },
		{ name: 'the source names a split', target: stackIds.solo, source: stackIds.sideSplit },
		{ name: 'the target is the source', target: stackIds.solo, source: stackIds.solo },
		{
			name: 'the target shares a stack with the source pane',
			target: stackIds.tabA1,
			source: stackIds.tabA3
		},
		{
			name: 'the target is in the source stack',
			target: stackIds.tabA1,
			source: stackIds.stackA
		}
	])('returns the same root when $name', ({ target, source }) => {
		const root = createStackLayout();

		const result = stackPanes(root, target, source, NEW_STACK_ID);

		expect(result).toBe(root);
	});

	it('merges a plain pane into a plain pane as a new stack showing the source', () => {
		const root = createLayout();

		const result = stackPanes(root, ids.mycam, ids.mycam2, NEW_STACK_ID);

		expect(result).toEqual(
			buildCameraRoot(
				buildStack(NEW_STACK_ID, [cameraPane, camera2Pane], ids.mycam2),
				buildSplit(ids.innerSplit, 'row', 0.6, timeSeriesPane, sensorPane)
			)
		);
	});

	it('appends a plain pane to a target stack and shows it', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.tabA1, stackIds.solo, NEW_STACK_ID);

		expect(result).toEqual(
			buildStackRoot(
				buildStack(stackIds.stackA, [tabA1, tabA2, tabA3, soloPane], stackIds.solo),
				tabStackB
			)
		);
	});

	it('merges a stack into a plain pane, keeping the source order and active pane', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.solo, stackIds.stackB, NEW_STACK_ID);

		expect(result).toEqual(
			buildStackRoot(tabStackA, buildStack(NEW_STACK_ID, [soloPane, tabB1, tabB2], stackIds.tabB1))
		);
	});

	it('merges a stack into a stack and shows the source active pane', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.tabA1, stackIds.stackB, NEW_STACK_ID);

		expect(result).toEqual(
			buildStackRoot(
				buildStack(stackIds.stackA, [tabA1, tabA2, tabA3, tabB1, tabB2], stackIds.tabB1),
				soloPane
			)
		);
	});

	it('takes a stacked pane out of its stack and applies the active fallback', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.solo, stackIds.tabA2, NEW_STACK_ID);

		expect(result).toEqual(
			buildStackRoot(
				buildStack(stackIds.stackA, [tabA1, tabA3], stackIds.tabA3),
				buildSplit(
					stackIds.sideSplit,
					'column',
					0.4,
					buildStack(NEW_STACK_ID, [soloPane, tabA2], stackIds.tabA2),
					tabStackB
				)
			)
		);
	});

	it('collapses a source stack left with one pane to that pane', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.solo, stackIds.tabB2, NEW_STACK_ID);

		expect(result).toEqual(
			buildStackRoot(
				tabStackA,
				buildSplit(
					stackIds.sideSplit,
					'column',
					0.4,
					buildStack(NEW_STACK_ID, [soloPane, tabB2], stackIds.tabB2),
					tabB1
				)
			)
		);
	});

	it.each([
		{ name: 'a stack into a stack', target: stackIds.tabA1, source: stackIds.stackB },
		{ name: 'a stacked pane into a plain pane', target: stackIds.solo, source: stackIds.tabA2 },
		{ name: 'a plain pane into a stack', target: stackIds.tabA1, source: stackIds.solo }
	])('leaves a deep-frozen input unchanged when stacking $name', ({ target, source }) => {
		const root = deepFreeze(createStackLayout());
		const before = structuredClone(root);

		const result = stackPanes(root, target, source, NEW_STACK_ID);

		expect(root).toEqual(before);
		expect(result).not.toBe(root);
	});
});

describe('stackPanes with an index', () => {
	it.each([
		{ index: 0, expected: [soloPane, tabA1, tabA2, tabA3] },
		{ index: 2, expected: [tabA1, tabA2, soloPane, tabA3] },
		{ index: 3, expected: [tabA1, tabA2, tabA3, soloPane] },
		{ index: 99, expected: [tabA1, tabA2, tabA3, soloPane] },
		{ index: -1, expected: [soloPane, tabA1, tabA2, tabA3] },
		{ index: -5, expected: [soloPane, tabA1, tabA2, tabA3] },
		{ index: 1.9, expected: [tabA1, soloPane, tabA2, tabA3] },
		{ index: undefined, expected: [tabA1, tabA2, tabA3, soloPane] }
	])('puts the source at index $index of a stacked target', ({ index, expected }) => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.tabA1, stackIds.solo, NEW_STACK_ID, index);

		expect(result).toEqual(
			buildStackRoot(buildStack(stackIds.stackA, expected, stackIds.solo), tabStackB)
		);
	});

	it.each([
		{ index: 0, expected: [camera2Pane, cameraPane] },
		{ index: 1, expected: [cameraPane, camera2Pane] }
	])('puts the source at index $index of an unstacked target', ({ index, expected }) => {
		const root = createLayout();

		const result = stackPanes(root, ids.mycam, ids.mycam2, NEW_STACK_ID, index);

		expect(result).toEqual(
			buildCameraRoot(
				buildStack(NEW_STACK_ID, expected, ids.mycam2),
				buildSplit(ids.innerSplit, 'row', 0.6, timeSeriesPane, sensorPane)
			)
		);
	});

	it('inserts a whole source stack at an index in its own order', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.tabA1, stackIds.stackB, NEW_STACK_ID, 1);

		expect(result).toEqual(
			buildStackRoot(
				buildStack(stackIds.stackA, [tabA1, tabB1, tabB2, tabA2, tabA3], stackIds.tabB1),
				soloPane
			)
		);
	});

	it('inserts a whole source stack before an unstacked target at index 0', () => {
		const root = createStackLayout();

		const result = stackPanes(root, stackIds.solo, stackIds.stackB, NEW_STACK_ID, 0);

		expect(result).toEqual(
			buildStackRoot(tabStackA, buildStack(NEW_STACK_ID, [tabB1, tabB2, soloPane], stackIds.tabB1))
		);
	});
});
