import type { FloatSize } from '../FloatPanes/float-geometry.ts';
import type { LayoutNode, PaneNode, SplitDirection } from '../layout.ts';

/**
 * Folds `paneMinSize` over a subtree into the smallest extent the subtree can have along
 * `direction`, in pixels. `row` reads widths and `column` reads heights. A split along `direction`
 * adds its two children, a split across it takes the larger, a stack takes its largest pane because
 * one shows at a time, and a float node takes its base because its windows draw over it.
 */
export function computeSubtreeMinSize<TData>(
	node: LayoutNode<TData> | undefined,
	direction: SplitDirection,
	paneMinSize: (pane: PaneNode<TData>) => FloatSize
): number {
	if (!node) return 0;

	switch (node.type) {
		case 'pane': {
			const size = paneMinSize(node);
			return direction === 'row' ? size.width : size.height;
		}
		case 'stack':
			return Math.max(
				0,
				...node.panes.map((pane) => computeSubtreeMinSize(pane, direction, paneMinSize))
			);
		case 'split': {
			const first = computeSubtreeMinSize(node.first, direction, paneMinSize);
			const second = computeSubtreeMinSize(node.second, direction, paneMinSize);
			return node.direction === direction ? first + second : Math.max(first, second);
		}
		case 'float':
			return computeSubtreeMinSize(node.base, direction, paneMinSize);
		default: {
			const unreachable: never = node;
			return unreachable;
		}
	}
}
