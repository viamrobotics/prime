import type {
	LayoutNode,
	PaneNode,
	SplitDirection,
	SplitKey,
	SplitNode,
	StackNode
} from './layout.ts';
import {
	listChildren,
	isContainer,
	isSlot,
	removeChild,
	replaceChild,
	replaceChildren,
	type ContainerNode
} from './node-kind.ts';

const NEW_SPLIT_RATIO = 0.5;

export interface PathStep<TData> {
	parent: ContainerNode<TData>;
	/**
	 * The child's position in `parent`: 0 for `first` and 1 for `second` in a split, tab order in a
	 * stack, and in a float node the base first, when there is one, then each entry's content.
	 */
	index: number;
}

export interface FoundNode<TData> {
	node: LayoutNode<TData>;
	/** Each parent from the root down, empty when the node is the root. */
	path: PathStep<TData>[];
}

interface Stacking<TData> {
	panes: readonly PaneNode<TData>[];
	activeId: string;
}

/**
 * Finds the node with `id` at any depth, including inside stacks and float entries, with the path
 * of parents that leads to it.
 */
export function findNode<TData>(root: LayoutNode<TData>, id: string): FoundNode<TData> | undefined {
	if (root.id === id) return { node: root, path: [] };
	if (!isContainer(root)) return undefined;

	for (const [index, child] of listChildren(root).entries()) {
		const found = findNode(child, id);
		if (found) return { node: found.node, path: [{ parent: root, index }, ...found.path] };
	}

	return undefined;
}

/**
 * Puts `replacement` at the end of `path` and rebuilds each parent above it. Never mutates.
 *
 * @returns The new root, which is `replacement` itself when `path` is empty.
 */
export function replaceAtPath<TData>(
	path: PathStep<TData>[],
	replacement: LayoutNode<TData>
): LayoutNode<TData> {
	return path.reduceRight<LayoutNode<TData>>(
		(child, { parent, index }) => replaceChild(parent, index, child),
		replacement
	);
}

/**
 * Removes the found node, collapsing each parent it empties.
 *
 * @returns The new root. `undefined` when nothing remains.
 */
export function removeFound<TData>(found: FoundNode<TData>): LayoutNode<TData> | undefined {
	const step = found.path.at(-1);
	if (!step) return undefined;

	const parentPath = found.path.slice(0, -1);
	const replacement = removeChild(step.parent, step.index);
	if (replacement) return replaceAtPath(parentPath, replacement);
	return removeFound({ node: step.parent, path: parentPath });
}

/**
 * Exchanges the positions of two panes, wherever each sits, in a split or a stack. Never mutates
 * `root`. Each split keeps its `ratio`, so sizes stay with the positions rather than following the
 * panes. `activeId` also stays with the position, so a pane swapped into a stack's shown position
 * becomes its active pane.
 *
 * @returns A new root with the two pane nodes exchanged. The same `root` reference when the ids
 * are equal or either one names no pane. `undefined` when `root` is.
 */
export function swapPanes<TData>(
	root: LayoutNode<TData> | undefined,
	firstId: string,
	secondId: string
): LayoutNode<TData> | undefined {
	if (!root || firstId === secondId) return root;

	const first = findNode(root, firstId)?.node;
	const second = findNode(root, secondId)?.node;
	if (first?.type !== 'pane' || second?.type !== 'pane') return root;

	return exchangeNodes(root, first, second);
}

/**
 * Moves a pane beside another pane's slot, which is the target's stack when the target is stacked
 * and the target itself otherwise. Never mutates `root`. The moved pane first leaves its place the
 * way `removePane` removes it. The slot is then replaced by a new `direction` split with id
 * `newSplitId` and `ratio` 0.5, which holds the moved pane in `key` and the slot in the other.
 * Moving a stacked pane beside one of its own stack's panes takes it out of that stack.
 *
 * @returns A new root. The same `root` reference when the ids are equal, either one names no pane,
 * or the moved pane is the root. `undefined` when `root` is.
 */
export function movePane<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string,
	targetId: string,
	direction: SplitDirection,
	key: SplitKey,
	newSplitId: string
): LayoutNode<TData> | undefined {
	if (!root || paneId === targetId) return root;

	const moved = findNode(root, paneId);
	const target = findNode(root, targetId);
	if (moved?.node.type !== 'pane' || target?.node.type !== 'pane') return root;

	const remaining = removeFound(moved)!;

	return insertBeside(remaining, targetId, moved.node, direction, key, newSplitId);
}

/**
 * Adds a pane beside the upper-right slot. Never mutates `root`. The walk from the root follows
 * `first` through a `column` split and `second` through a `row` split, and stops at a pane or a
 * stack, or at a float node with no `base`, which takes the new pane as its `base`. Otherwise the
 * new pane goes above the found slot when its parent is a `row` split, and to its right otherwise,
 * in a new split with id `newSplitId` and `ratio` 0.5.
 *
 * @returns A new root. `pane` itself when `root` is `undefined`.
 */
export function addPaneToUpperRight<TData>(
	root: LayoutNode<TData> | undefined,
	pane: PaneNode<TData>,
	newSplitId: string
): LayoutNode<TData> {
	if (!root) return pane;

	const slot = findUpperRightSlot(root);
	switch (slot.node.type) {
		case 'float':
			return replaceAtPath(slot.path, { ...slot.node, base: pane });
		case 'pane':
		case 'stack':
		case 'split':
			return replaceAtPath(slot.path, splitAtUpperRight(slot, pane, newSplitId));
		default:
			return slot.node satisfies never;
	}
}

/**
 * Removes a pane. Never mutates `root`. A pane in a split leaves it, and its sibling takes the
 * split's place. A stacked pane leaves its stack. When it was active, the next pane becomes active,
 * or the previous one when it was last. A stack left with one pane is replaced by that pane.
 *
 * @returns A new root. `undefined` when the pane was the root, since nothing remains. The same
 * `root` reference when `paneId` names no pane.
 */
export function removePane<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string
): LayoutNode<TData> | undefined {
	if (!root) return undefined;
	const found = findNode(root, paneId);
	if (found?.node.type !== 'pane') return root;
	return removeFound(found);
}

/**
 * Replaces a pane's `data`, wherever it sits. Never mutates `root`. Compares by reference, so a
 * consumer that wants a deep comparison does it before calling.
 *
 * @returns A new root. The same `root` reference when `paneId` names no pane or `data` is already
 * the pane's data.
 */
export function updatePaneData<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string,
	data: TData
): LayoutNode<TData> | undefined {
	if (!root) return undefined;

	const found = findNode(root, paneId);
	if (found?.node.type !== 'pane' || found.node.data === data) return root;
	const updated: PaneNode<TData> = { ...found.node, data };
	return replaceAtPath(found.path, updated);
}

/**
 * Shows a stacked pane by making it its stack's `activeId`. Never mutates `root`.
 *
 * @returns A new root. The same `root` reference when `paneId` names no stacked pane or the pane is
 * already active. `undefined` when `root` is.
 */
export function selectPane<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string
): LayoutNode<TData> | undefined {
	if (!root) return undefined;

	const found = findNode(root, paneId);
	const stack = found && findParentStack(found);
	if (!found || !stack || stack.activeId === paneId) return root;
	return replaceAtPath(resolveSlotPath(found), { ...stack, activeId: paneId });
}

/**
 * Stacks a pane, or every pane of a stack, with a target pane. Never mutates `root`. The source
 * first leaves its place the way `removePane` or `moveStack` removes it. A stacked target's stack
 * then gains the source's panes at `index` in its tab order. An unstacked target is replaced by a
 * new stack with id `newStackId` that holds the target, with the source's panes at `index`. The
 * stack shows the source pane, or the source stack's active pane.
 *
 * @param sourceId Names a pane or a stack.
 * @param index Where the source's panes go in the target's tab order, clamped to it. Defaults to
 * the end.
 * @returns A new root. The same `root` reference when `sourceId` names neither a pane nor a stack,
 * `targetPaneId` names no pane, or the target already shares a stack with the source or is the
 * source. `undefined` when `root` is.
 */
export function stackPanes<TData>(
	root: LayoutNode<TData> | undefined,
	targetPaneId: string,
	sourceId: string,
	newStackId: string,
	index?: number
): LayoutNode<TData> | undefined {
	if (!root || targetPaneId === sourceId) return root;

	const target = findNode(root, targetPaneId);
	const source = findNode(root, sourceId);
	if (target?.node.type !== 'pane' || !source) return root;

	const stacking = findStacking(source.node);
	if (!stacking) return root;
	const sourceStackId = findParentStack(source)?.id ?? source.node.id;
	if (findParentStack(target)?.id === sourceStackId) return root;

	const remaining = removeFound(source)!;

	const targetInRemaining = findNode(remaining, targetPaneId)!;
	const targetStack = findParentStack(targetInRemaining);
	const stackedPanes = targetStack?.panes ?? [target.node];
	const insertAt = clampIndex(index ?? stackedPanes.length, stackedPanes.length);
	const stack: StackNode<TData> = {
		type: 'stack',
		id: targetStack?.id ?? newStackId,
		panes: stackedPanes.toSpliced(insertAt, 0, ...stacking.panes),
		activeId: stacking.activeId
	};

	return replaceAtPath(resolveSlotPath(targetInRemaining), stack);
}

/**
 * Moves a stacked pane to `index` in its stack's tab order. Never mutates `root`. The stack's
 * `activeId` is unchanged.
 *
 * @param index The pane's position once moved, clamped to the stack.
 * @returns A new root. The same `root` reference when `paneId` names no stacked pane or the pane is
 * already at `index`. `undefined` when `root` is.
 */
export function reorderPane<TData>(
	root: LayoutNode<TData> | undefined,
	paneId: string,
	index: number
): LayoutNode<TData> | undefined {
	if (!root) return undefined;

	const found = findNode(root, paneId);
	const stack = found && findParentStack(found);
	if (found?.node.type !== 'pane' || !stack) return root;

	const { panes } = stack;
	const from = panes.findIndex((pane) => pane.id === paneId);
	const to = clampIndex(index, panes.length - 1);
	if (from === to) return root;

	const reordered = panes.toSpliced(from, 1).toSpliced(to, 0, found.node);
	return replaceAtPath(resolveSlotPath(found), { ...stack, panes: reordered });
}

/**
 * Moves a whole stack beside a pane's slot, which is the pane's stack when it is stacked and the
 * pane itself otherwise. Never mutates `root`. The stack leaves its parent split, and its old
 * sibling takes the split's place. The slot is then replaced by a new `direction` split with id
 * `newSplitId` and `ratio` 0.5, which holds the stack in `key` and the slot in the other.
 *
 * @returns A new root. The same `root` reference when `stackId` names no stack, `targetPaneId`
 * names no pane, the target is in the stack, or the stack is the root. `undefined` when `root` is.
 */
export function moveStack<TData>(
	root: LayoutNode<TData> | undefined,
	stackId: string,
	targetPaneId: string,
	direction: SplitDirection,
	key: SplitKey,
	newSplitId: string
): LayoutNode<TData> | undefined {
	if (!root) return undefined;

	const source = findNode(root, stackId);
	const target = findNode(root, targetPaneId);
	if (source?.node.type !== 'stack' || target?.node.type !== 'pane') return root;
	if (findParentStack(target)?.id === stackId) return root;

	const remaining = removeFound(source)!;

	return insertBeside(remaining, targetPaneId, source.node, direction, key, newSplitId);
}

/**
 * Exchanges two slots. Each id names a pane or a stack, and a stacked pane stands for its whole
 * stack, so a pane in a stack never trades places alone. Never mutates `root`. Each split keeps its
 * `ratio`, so sizes stay with the positions.
 *
 * @returns A new root. The same `root` reference when either id names neither a pane nor a stack,
 * or both name the same slot. `undefined` when `root` is.
 */
export function swapSlots<TData>(
	root: LayoutNode<TData> | undefined,
	firstId: string,
	secondId: string
): LayoutNode<TData> | undefined {
	if (!root) return undefined;

	const first = findNode(root, firstId);
	const second = findNode(root, secondId);
	if (!first || !second) return root;

	const firstSlot = resolveSlot(first);
	const secondSlot = resolveSlot(second);
	if (!isSlot(firstSlot) || !isSlot(secondSlot)) return root;
	if (firstSlot.id === secondSlot.id) return root;

	return exchangeNodes(root, firstSlot, secondSlot);
}

function clampIndex(index: number, max: number) {
	return Math.min(Math.max(Math.trunc(index), 0), max);
}

function findParentStack<TData>(found: FoundNode<TData>): StackNode<TData> | undefined {
	const parent = found.path.at(-1)?.parent;
	return parent?.type === 'stack' ? parent : undefined;
}

function resolveSlot<TData>(found: FoundNode<TData>): LayoutNode<TData> {
	return findParentStack(found) ?? found.node;
}

function resolveSlotPath<TData>(found: FoundNode<TData>): PathStep<TData>[] {
	return findParentStack(found) ? found.path.slice(0, -1) : found.path;
}

function createSplit<TData>(
	node: LayoutNode<TData>,
	slot: LayoutNode<TData>,
	direction: SplitDirection,
	key: SplitKey,
	id: string
): SplitNode<TData> {
	const [first, second] = key === 'first' ? [node, slot] : [slot, node];
	return { type: 'split', id, direction, ratio: NEW_SPLIT_RATIO, first, second };
}

function insertBeside<TData>(
	root: LayoutNode<TData>,
	targetPaneId: string,
	node: LayoutNode<TData>,
	direction: SplitDirection,
	key: SplitKey,
	newSplitId: string
): LayoutNode<TData> {
	const found = findNode(root, targetPaneId);
	if (!found) return root;

	return replaceAtPath(
		resolveSlotPath(found),
		createSplit(node, resolveSlot(found), direction, key, newSplitId)
	);
}

// Pane nodes also match inside stacks, and a stack's `activeId` then follows its position.
function exchangeNodes<TData>(
	node: LayoutNode<TData>,
	first: LayoutNode<TData>,
	second: LayoutNode<TData>
): LayoutNode<TData> {
	if (node.id === first.id) return second;
	if (node.id === second.id) return first;
	if (!isContainer(node)) return node;

	const children = listChildren(node);
	const exchanged = children.map((child) => exchangeNodes(child, first, second));
	return replaceChildren(node, exchanged);
}

function findUpperRightStep<TData>(node: LayoutNode<TData>): PathStep<TData> | undefined {
	switch (node.type) {
		case 'split':
			return { parent: node, index: node.direction === 'column' ? 0 : 1 };
		case 'float':
			return node.base ? { parent: node, index: 0 } : undefined;
		case 'pane':
		case 'stack':
			return undefined;
		default:
			return node satisfies never;
	}
}

function findUpperRightSlot<TData>(root: LayoutNode<TData>): FoundNode<TData> {
	const path: PathStep<TData>[] = [];
	let node = root;
	for (let step = findUpperRightStep(node); step; step = findUpperRightStep(node)) {
		path.push(step);
		node = listChildren(step.parent)[step.index]!;
	}

	return { node, path };
}

function splitAtUpperRight<TData>(
	slot: FoundNode<TData>,
	pane: PaneNode<TData>,
	newSplitId: string
): SplitNode<TData> {
	const parent = slot.path.at(-1)?.parent;
	const isParentRow = parent?.type === 'split' && parent.direction === 'row';
	const [direction, key]: [SplitDirection, SplitKey] = isParentRow
		? ['column', 'first']
		: ['row', 'second'];
	return createSplit(pane, slot.node, direction, key, newSplitId);
}

function findStacking<TData>(node: LayoutNode<TData>): Stacking<TData> | undefined {
	switch (node.type) {
		case 'pane':
			return { panes: [node], activeId: node.id };
		case 'stack':
			return { panes: node.panes, activeId: node.activeId };
		case 'split':
		case 'float':
			return undefined;
		default:
			return node satisfies never;
	}
}
