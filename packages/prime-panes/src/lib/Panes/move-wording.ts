import type { DropRegion, EdgeRegion } from '../drop-region.ts';

export const CANCELED_MESSAGE = 'Move canceled.';

export const missingMoveTriggerWarnings = {
	pane: (label) =>
		`Panes: a drag started in pane "${label}", which has no Panes.MoveTrigger. Dragging alone fails WCAG 2.5.7 (Dragging Movements), so render a Panes.MoveTrigger in the pane to move it without dragging. A Panes.MoveTrigger that mounts only on demand, such as inside a menu, still triggers this warning until it first mounts.`,
	stack: (label) =>
		`Panes: a stack drag started in pane "${label}", which has no Panes.MoveTrigger with target="stack". Dragging alone fails WCAG 2.5.7 (Dragging Movements), so render a Panes.MoveTrigger with target="stack" in the pane to move its stack without dragging. A Panes.MoveTrigger that mounts only on demand, such as inside a menu, still triggers this warning until it first mounts.`,
	float: (label) =>
		`Panes: a window drag started in pane "${label}", which has no Panes.MoveTrigger with target="float". Dragging alone fails WCAG 2.5.7 (Dragging Movements), so render a Panes.MoveTrigger with target="float" in the pane to dock its window without dragging, and controls that call setFloatRect to move or resize it. A Panes.MoveTrigger that mounts only on demand, such as inside a menu, still triggers this warning until it first mounts.`
} as const satisfies Record<'pane' | 'stack' | 'float', (label: string) => string>;

const EDGE_PHRASE_BY_REGION = {
	left: 'left of',
	right: 'right of',
	top: 'above',
	bottom: 'below'
} as const satisfies Record<EdgeRegion, string>;

const DOCK_PHRASE_BY_REGION = {
	...EDGE_PHRASE_BY_REGION,
	center: 'swapped with',
	stack: 'stacked with'
} as const satisfies Record<DropRegion, string>;

const labelListFormat = new Intl.ListFormat('en', { type: 'conjunction' });

// `position` counts from one.
interface TabPosition {
	position: number;
	total: number;
}

/** Joins labels as an English list, such as `A, B, and C`. */
export function joinLabels(labels: readonly string[]): string {
	return labelListFormat.format(labels);
}

export function formatMovingNotice(moving: string): string {
	return `Moving ${moving}. Choose a destination with the pointer or arrow keys, or press Escape.`;
}

export function formatStartedMessage(moving: string): string {
	return `${formatMovingNotice(moving)} The arrow keys move between sides and panes, Tab moves between destinations, Enter places the pane, and Escape cancels.`;
}

export function formatRejectedMessage(moving: string): string {
	return `${moving} was not moved.`;
}

export function formatFloatName(moving: string): string {
	return `Float ${moving}`;
}

export function formatFloatedMessage(moving: string): string {
	return `Floated ${moving}.`;
}

export function formatDestinationName(moving: string, target: string): string {
	return `Move ${moving} to ${target}`;
}

export function formatReorderName(moving: string, tabPosition: TabPosition): string {
	return `Move ${moving} to ${formatPositionPhrase(tabPosition)}`;
}

export function formatReorderedMessage(moving: string, tabPosition: TabPosition): string {
	return `${moving} moved to ${formatPositionPhrase(tabPosition)}.`;
}

export function formatTargetName(
	region: DropRegion,
	moving: string,
	target: string,
	tabPosition?: TabPosition
): string {
	if (region === 'center') {
		return `Swap ${moving} with ${target}`;
	}

	if (region === 'stack') {
		const stackName = `Stack ${moving} with ${target}`;
		return tabPosition ? `${stackName} at ${formatPositionPhrase(tabPosition)}` : stackName;
	}

	return `Place ${moving} ${EDGE_PHRASE_BY_REGION[region]} ${target}`;
}

export function formatPlacedMessage(region: DropRegion, moving: string, target: string): string {
	if (region === 'center') {
		return `${moving} swapped with ${target}.`;
	}

	if (region === 'stack') {
		return `${moving} stacked with ${target}.`;
	}

	return `${moving} placed ${EDGE_PHRASE_BY_REGION[region]} ${target}.`;
}

export function formatDockedMessage(region: DropRegion, moving: string, target: string): string {
	return `Docked ${moving} ${DOCK_PHRASE_BY_REGION[region]} ${target}.`;
}

function formatPositionPhrase({ position, total }: TabPosition): string {
	return `position ${position} of ${total}`;
}
