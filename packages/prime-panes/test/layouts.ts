import type {
	FloatNode,
	LayoutNode,
	PaneNode,
	SplitDirection,
	SplitNode,
	StackNode
} from '../src/lib/layout.ts';

export const ids = {
	rootSplit: 'root-split',
	mycam: 'mycam',
	innerSplit: 'inner-split',
	mytimeseries: 'mytimeseries',
	lowerSplit: 'lower-split',
	mysensor: 'mysensor',
	mycam2: 'mycam2'
};

export const layoutRoot: LayoutNode<PaneData> = {
	type: 'split',
	id: ids.rootSplit,
	direction: 'column',
	ratio: 0.3,
	first: { type: 'pane', id: ids.mycam, data: { label: 'Camera' } },
	second: {
		type: 'split',
		id: ids.innerSplit,
		direction: 'row',
		ratio: 0.6,
		first: { type: 'pane', id: ids.mytimeseries, data: { label: 'Time series' } },
		second: {
			type: 'split',
			id: ids.lowerSplit,
			direction: 'column',
			ratio: 0.5,
			first: { type: 'pane', id: ids.mysensor, data: { label: 'Sensor stat' } },
			second: { type: 'pane', id: ids.mycam2, data: { label: 'Camera 2' } }
		}
	}
};

export const stackIds = {
	rootSplit: 'stack-root-split',
	stackA: 'stack-a',
	tabA1: 'tab-a1',
	tabA2: 'tab-a2',
	tabA3: 'tab-a3',
	sideSplit: 'stack-side-split',
	solo: 'solo',
	stackB: 'stack-b',
	tabB1: 'tab-b1',
	tabB2: 'tab-b2'
};

export const cameraPane = buildPane(ids.mycam, 'Camera');
export const timeSeriesPane = buildPane(ids.mytimeseries, 'Time series');
export const sensorPane = buildPane(ids.mysensor, 'Sensor stat');
export const camera2Pane = buildPane(ids.mycam2, 'Camera 2');

export const soloPane = buildLabeledPane(stackIds.solo);
export const tabA1 = buildLabeledPane(stackIds.tabA1);
export const tabA2 = buildLabeledPane(stackIds.tabA2);
export const tabA3 = buildLabeledPane(stackIds.tabA3);
export const tabB1 = buildLabeledPane(stackIds.tabB1);
export const tabB2 = buildLabeledPane(stackIds.tabB2);
export const tabStackA = buildStack(stackIds.stackA, [tabA1, tabA2, tabA3], stackIds.tabA2);
export const tabStackB = buildStack(stackIds.stackB, [tabB1, tabB2], stackIds.tabB1);

export const camA = buildPane('cam-a', 'Camera A');
export const camB = buildPane('cam-b', 'Camera B');
export const camC = buildPane('cam-c', 'Camera C');
export const solo = buildPane('solo', 'Solo');

export const cameras: StackNode<PaneData> = {
	type: 'stack',
	id: 'cameras',
	panes: [camA, camB, camC],
	activeId: 'cam-a'
};

export const cameraRow: SplitNode<PaneData> = {
	type: 'split',
	id: 'row',
	direction: 'row',
	ratio: 0.7,
	first: cameras,
	second: solo
};

export const stackA: StackNode<PaneData> = {
	type: 'stack',
	id: 'stack-a',
	panes: [buildPane('a1', 'A1'), buildPane('a2', 'A2')],
	activeId: 'a1'
};

export const stackB: StackNode<PaneData> = {
	type: 'stack',
	id: 'stack-b',
	panes: [buildPane('b1', 'B1'), buildPane('b2', 'B2'), buildPane('b3', 'B3')],
	activeId: 'b2'
};

export const twoStacks: SplitNode<PaneData> = {
	type: 'split',
	id: 'two',
	direction: 'row',
	ratio: 0.5,
	first: stackA,
	second: stackB
};

export const floatIds = {
	float: 'float',
	base: 'float-base',
	baseLeft: 'float-base-left',
	baseRight: 'float-base-right',
	entryA: 'entry-a',
	entryB: 'entry-b',
	paneA: 'float-pane-a',
	paneB: 'float-pane-b'
};

export const nestedFloatIds = {
	splitFirst: 'nested-first',
	splitSecond: 'nested-second',
	stackFirst: 'nested-stack-first',
	stackSecond: 'nested-stack-second'
};

const stackLayoutRoot: LayoutNode<PaneData> = {
	type: 'split',
	id: stackIds.rootSplit,
	direction: 'row',
	ratio: 0.6,
	first: {
		type: 'stack',
		id: stackIds.stackA,
		panes: [
			buildLabeledPane(stackIds.tabA1),
			buildLabeledPane(stackIds.tabA2),
			buildLabeledPane(stackIds.tabA3)
		],
		activeId: stackIds.tabA2
	},
	second: {
		type: 'split',
		id: stackIds.sideSplit,
		direction: 'column',
		ratio: 0.4,
		first: buildLabeledPane(stackIds.solo),
		second: {
			type: 'stack',
			id: stackIds.stackB,
			panes: [buildLabeledPane(stackIds.tabB1), buildLabeledPane(stackIds.tabB2)],
			activeId: stackIds.tabB1
		}
	}
};

export interface PaneData {
	label: string;
}

export function createLayout(): LayoutNode<PaneData> {
	return structuredClone(layoutRoot);
}

export function deepFreeze<TValue>(value: TValue): TValue {
	if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
		Object.freeze(value);
		Object.values(value).forEach(deepFreeze);
	}
	return value;
}

export function expectSplit(node: LayoutNode<PaneData> | undefined): SplitNode<PaneData> {
	if (node?.type !== 'split') {
		throw new Error('node is not a split');
	}
	return node;
}

export function createStackLayout(): LayoutNode<PaneData> {
	return structuredClone(stackLayoutRoot);
}

export function expectStack(node: LayoutNode<PaneData> | undefined): StackNode<PaneData> {
	if (node?.type !== 'stack') {
		throw new Error('node is not a stack');
	}
	return node;
}

export function collectTabIds(stack: StackNode<PaneData>): string[] {
	return stack.panes.map((pane) => pane.id);
}

export function buildPane(id: string, label: string): PaneNode<PaneData> {
	return { type: 'pane', id, data: { label } };
}

export function buildSplit(
	id: string,
	direction: SplitDirection,
	ratio: number,
	first: LayoutNode<PaneData>,
	second: LayoutNode<PaneData>
): LayoutNode<PaneData> {
	return { type: 'split', id, direction, ratio, first, second };
}

export function buildStack(
	id: string,
	panes: PaneNode<PaneData>[],
	activeId: string
): StackNode<PaneData> {
	return { type: 'stack', id, panes, activeId };
}

export function buildCameraLayout(
	camera: LayoutNode<PaneData>,
	timeSeries: LayoutNode<PaneData>,
	sensor: LayoutNode<PaneData>,
	camera2: LayoutNode<PaneData>
): LayoutNode<PaneData> {
	return buildSplit(
		ids.rootSplit,
		'column',
		0.3,
		camera,
		buildSplit(
			ids.innerSplit,
			'row',
			0.6,
			timeSeries,
			buildSplit(ids.lowerSplit, 'column', 0.5, sensor, camera2)
		)
	);
}

export function buildStackLayout(
	stackA: LayoutNode<PaneData>,
	solo: LayoutNode<PaneData>,
	stackB: LayoutNode<PaneData>
): LayoutNode<PaneData> {
	return buildSplit(
		stackIds.rootSplit,
		'row',
		0.6,
		stackA,
		buildSplit(stackIds.sideSplit, 'column', 0.4, solo, stackB)
	);
}

export function buildStackRoot(
	first: LayoutNode<PaneData>,
	second: LayoutNode<PaneData>
): LayoutNode<PaneData> {
	return buildSplit(stackIds.rootSplit, 'row', 0.6, first, second);
}

export function createFloatLayout(): LayoutNode<PaneData> {
	return {
		type: 'float',
		id: floatIds.float,
		base: {
			type: 'split',
			id: floatIds.base,
			direction: 'row',
			ratio: 0.5,
			first: buildLabeledPane(floatIds.baseLeft),
			second: buildLabeledPane(floatIds.baseRight)
		},
		floats: [
			{
				id: floatIds.entryA,
				rect: { x: 0, y: 0, width: 100, height: 80 },
				content: buildLabeledPane(floatIds.paneA)
			},
			{
				id: floatIds.entryB,
				rect: { x: 50, y: 50, width: 120, height: 90 },
				content: buildLabeledPane(floatIds.paneB)
			}
		]
	};
}

export function expectFloat(node: LayoutNode<PaneData> | undefined): FloatNode<PaneData> {
	if (node?.type !== 'float') {
		throw new Error('node is not a float');
	}
	return node;
}

export function createNestedFloatLayout(): LayoutNode<PaneData> {
	const layout = expectFloat(createFloatLayout());
	return {
		...layout,
		floats: [
			{
				...layout.floats[0]!,
				content: {
					type: 'split',
					id: 'nested-split',
					direction: 'row',
					ratio: 0.5,
					first: buildLabeledPane(nestedFloatIds.splitFirst),
					second: buildLabeledPane(nestedFloatIds.splitSecond)
				}
			},
			{
				...layout.floats[1]!,
				content: {
					type: 'stack',
					id: 'nested-stack',
					panes: [
						buildLabeledPane(nestedFloatIds.stackFirst),
						buildLabeledPane(nestedFloatIds.stackSecond)
					],
					activeId: nestedFloatIds.stackFirst
				}
			}
		]
	};
}

export function buildLabeledPane(id: string): PaneNode<PaneData> {
	return buildPane(id, id);
}
