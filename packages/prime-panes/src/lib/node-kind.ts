import { floatAdapter } from './FloatPanes/float-adapter.ts';
import type { LayoutNode, PaneNode, StackNode } from './layout.ts';
import { splitAdapter } from './SplitPanes/split-adapter.ts';
import { stackAdapter } from './stack-adapter.ts';

const adapters: { [TKind in ContainerKind]: ContainerAdapter<TKind> } = {
	split: splitAdapter,
	stack: stackAdapter,
	float: floatAdapter
};

export type ContainerNode<TData> = Exclude<LayoutNode<TData>, PaneNode<TData>>;

export type Slot<TData> = PaneNode<TData> | StackNode<TData>;

export interface ContainerAdapter<TKind extends ContainerKind> {
	/** In a fixed order that `index` arguments refer to. */
	listChildren: <TData>(node: ContainerOfKind<TData, TKind>) => readonly LayoutNode<TData>[];
	/** Returns `node` itself when every child is the same reference. */
	replaceChildren: <TData>(
		node: ContainerOfKind<TData, TKind>,
		children: readonly LayoutNode<TData>[]
	) => ContainerNode<TData>;
	/**
	 * A split collapses to its other child, a stack left with one pane to that pane, and a float node
	 * left with no entries to its base. `undefined` when the node leaves too.
	 */
	removeChild: <TData>(
		node: ContainerOfKind<TData, TKind>,
		index: number
	) => LayoutNode<TData> | undefined;
}

type ContainerKind = ContainerNode<unknown>['type'];

type ContainerOfKind<TData, TKind extends ContainerKind> = Extract<
	ContainerNode<TData>,
	{ type: TKind }
>;

export function isContainer<TData>(node: LayoutNode<TData>): node is ContainerNode<TData> {
	return node.type !== 'pane';
}

export function isSlot<TData>(node: LayoutNode<TData>): node is Slot<TData> {
	return node.type === 'pane' || node.type === 'stack';
}

export function listChildren<TData>(node: LayoutNode<TData>): readonly LayoutNode<TData>[] {
	return isContainer(node) ? lookUpAdapter(node).listChildren(node) : [];
}

/** Returns `node` itself when `child` is already at `index`. */
export function replaceChild<TData>(
	node: ContainerNode<TData>,
	index: number,
	child: LayoutNode<TData>
): ContainerNode<TData> {
	const adapter = lookUpAdapter(node);
	return adapter.replaceChildren(node, adapter.listChildren(node).with(index, child));
}

export function replaceChildren<TData>(
	node: ContainerNode<TData>,
	children: readonly LayoutNode<TData>[]
): ContainerNode<TData> {
	return lookUpAdapter(node).replaceChildren(node, children);
}

export function removeChild<TData>(
	node: ContainerNode<TData>,
	index: number
): LayoutNode<TData> | undefined {
	return lookUpAdapter(node).removeChild(node, index);
}

// The registry pairs each kind with its own adapter, so the adapter at `node.type` accepts `node`.
function lookUpAdapter<TData>(node: ContainerNode<TData>): ContainerAdapter<ContainerKind> {
	return adapters[node.type] as ContainerAdapter<ContainerKind>;
}
