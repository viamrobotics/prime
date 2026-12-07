import { getContext, setContext } from 'svelte';
import type { Snippet } from 'svelte';
import type { PropTypes } from '@zag-js/svelte';
import type { Api } from '@zag-js/tree-view';

import type { TreeBranchClick } from './branch-click.ts';
import type { TreeNodeState } from './tree-node-state.ts';

const TREE_KEY = Symbol('prime-tree');
const NODE_KEY = Symbol('prime-tree-node');

interface TreeOptions<TNode> {
	api: () => Api<PropTypes, TNode>;
	node: () => Snippet<[TNode, TreeNodeState]>;
	branchClick: () => TreeBranchClick;
}

interface TreeContext<TNode> {
	readonly api: Api<PropTypes, TNode>;
	readonly node: Snippet<[TNode, TreeNodeState]>;
	readonly branchClick: TreeBranchClick;
}

interface TreeNodeOptions<TNode> {
	node: () => TNode;
	indexPath: () => number[];
	setSize: () => number;
	state: () => TreeNodeState;
}

interface TreeNodeContext<TNode> {
	readonly node: TNode;
	readonly indexPath: number[];
	/** How many siblings the node has, itself included. The parts' `aria-setsize`. */
	readonly setSize: number;
	readonly state: TreeNodeState;
}

export function provideTree<TNode>(options: TreeOptions<TNode>): TreeContext<TNode> {
	return setContext<TreeContext<TNode>>(TREE_KEY, {
		get api() {
			return options.api();
		},
		get node() {
			return options.node();
		},
		get branchClick() {
			return options.branchClick();
		}
	});
}

/** Throws when called outside a `Tree`. */
export function useTree(): TreeContext<unknown> {
	const context = getContext<TreeContext<unknown> | undefined>(TREE_KEY);
	if (!context) throw new Error('Tree parts must be rendered inside a Tree.');
	return context;
}

export function provideTreeNode<TNode>(options: TreeNodeOptions<TNode>): TreeNodeContext<TNode> {
	return setContext<TreeNodeContext<TNode>>(NODE_KEY, {
		get node() {
			return options.node();
		},
		get indexPath() {
			return options.indexPath();
		},
		get setSize() {
			return options.setSize();
		},
		get state() {
			return options.state();
		}
	});
}

/** Throws when called outside the `node` snippet. */
export function useTreeNode(): TreeNodeContext<unknown> {
	const context = useParentTreeNode();
	if (!context) throw new Error('Tree parts must be rendered inside the node snippet.');
	return context;
}

/** The enclosing node's context, or `undefined` for a root row. */
export function useParentTreeNode(): TreeNodeContext<unknown> | undefined {
	return getContext<TreeNodeContext<unknown> | undefined>(NODE_KEY);
}
