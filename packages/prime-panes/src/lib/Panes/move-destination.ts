import type { DropRegion } from '../drop-region.ts';
import type { PaneNode, StackNode } from '../layout.ts';

import { ALL_REGIONS, EDGE_REGIONS, OWN_SLOT_REGIONS } from './arrow-regions.ts';
import { joinLabels } from './move-wording.ts';

export interface MoveDestination {
	/** The pane the move targets. On the moving pane's own slot it is a stack-mate. */
	targetId: string;
	label: string;
	regions: readonly DropRegion[];
	insertion?: MoveInsertion;
}

/**
 * A pane stacks only over its `TabListDropRegion`, so `stack` is offered only with
 * `hasStackRegion`. The own slot of a moving pane in a stack offers a reorder when `hasTabList`.
 */
export interface DestinationZones {
	hasStackRegion: boolean;
	hasTabList: boolean;
}

// Indices count from zero.
interface MoveInsertion {
	lastIndex: number;
	total: number;
	defaultIndex: number;
	isReorder: boolean;
}

export function buildSlotDestination(
	node: PaneNode<unknown>,
	stack: StackNode<unknown> | undefined,
	hasStackRegion: boolean,
	label: string,
	movingPaneCount: number
): MoveDestination {
	if (!hasStackRegion) {
		const regions = ALL_REGIONS.filter((region) => region !== 'stack');
		return { targetId: node.id, label, regions };
	}

	if (stack === undefined) return { targetId: node.id, label, regions: ALL_REGIONS };

	const insertion = {
		lastIndex: stack.panes.length,
		total: stack.panes.length + movingPaneCount,
		defaultIndex: stack.panes.length,
		isReorder: false
	};

	return { targetId: node.id, label, regions: ALL_REGIONS, insertion };
}

export function buildOwnSlotDestination(
	stack: StackNode<unknown>,
	movingId: string,
	hasTabList: boolean,
	resolvePaneLabel: (paneId: string) => string
): MoveDestination {
	const stackMates = stack.panes.filter((pane) => pane.id !== movingId);
	const destination = {
		targetId: stackMates[0].id,
		label: joinLabels(stackMates.map((pane) => resolvePaneLabel(pane.id)))
	};

	if (!hasTabList) return { ...destination, regions: EDGE_REGIONS };

	// The moving pane keeps its place until the user picks another, so the first arrow moves it one step.
	const insertion = {
		lastIndex: stack.panes.length - 1,
		total: stack.panes.length,
		defaultIndex: stack.panes.findIndex((pane) => pane.id === movingId),
		isReorder: true
	};

	return { ...destination, regions: OWN_SLOT_REGIONS, insertion };
}
