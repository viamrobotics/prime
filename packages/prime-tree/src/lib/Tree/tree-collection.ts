import * as treeView from '@zag-js/tree-view';

import type { TreeAccessors } from './tree-accessors.ts';

const ROOT_VALUE = 'prime-tree-root';

// zag hangs the root nodes off one root node. It holds no data, so every tree shares this one.
const rootNode = {};

type TreeCollection<TNode> = ReturnType<typeof treeView.collection<TNode>>;

export function buildTreeCollection<TNode>(
	nodes: readonly TNode[],
	{ getValue, getLabel, getChildren, getChildCount, isDisabled }: TreeAccessors<TNode>
): TreeCollection<TNode> {
	return treeView.collection<TNode>({
		rootNode: rootNode as TNode,
		nodeToValue: (candidate) => (isRoot(candidate) ? ROOT_VALUE : getValue(candidate)),
		nodeToString: (candidate) => (isRoot(candidate) ? '' : getLabel(candidate)),
		nodeToChildren: (candidate) => [
			...((isRoot(candidate) ? nodes : getChildren(candidate)) ?? [])
		],
		nodeToChildrenCount: getChildCount
			? (candidate) => (isRoot(candidate) ? nodes.length : getChildCount(candidate))
			: undefined,
		isNodeDisabled: (candidate) => !isRoot(candidate) && (isDisabled?.(candidate) ?? false)
	});
}

function isRoot(candidate: unknown): boolean {
	return candidate === rootNode;
}
