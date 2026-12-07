import type { SplitDirection, SplitKey } from './layout.ts';

const PLACEMENTS = {
	left: { direction: 'row', key: 'first' },
	right: { direction: 'row', key: 'second' },
	top: { direction: 'column', key: 'first' },
	bottom: { direction: 'column', key: 'second' }
} as const;

const CENTER_FRACTION = 0.5;
// How far from a rect's center, as a fraction of its width or height, a point still reads as center.
const CENTER_ZONE_REACH = 0.2;

export type DropRegion = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'stack';
export type DropRect = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>;
export type EdgeRegion = Exclude<DropRegion, 'center' | 'stack'>;

interface Placement {
	direction: SplitDirection;
	key: SplitKey;
}

interface DragRegionZones {
	bodyRect: DropRect;
	regionRect: DropRect | undefined;
	tabListRect: DropRect | undefined;
	isOwnStack: boolean;
}

export function regionToPlacement(region: EdgeRegion): Placement {
	return PLACEMENTS[region];
}

export function containsPoint(rect: DropRect, clientX: number, clientY: number): boolean {
	return (
		clientX >= rect.left &&
		clientX < rect.left + rect.width &&
		clientY >= rect.top &&
		clientY < rect.top + rect.height
	);
}

/**
 * A point nearer the center than 20% of the rect's width across and 20% of its height down reads
 * as `center`. Elsewhere the axis with the larger relative offset picks the edge.
 */
export function computeDropRegion(
	clientX: number,
	clientY: number,
	rect: DropRect
): EdgeRegion | 'center' {
	const [offsetX, offsetY] = computeCenterOffset(clientX, clientY, rect);
	const absX = Math.abs(offsetX);
	const absY = Math.abs(offsetY);

	if (absX < CENTER_ZONE_REACH && absY < CENTER_ZONE_REACH) return 'center';
	return computeDominantEdge(offsetX, offsetY);
}

/**
 * `stack` inside `stackRect`, otherwise an edge or the center of `bodyRect`. A point outside
 * `bodyRect` reads as the nearest point on its border.
 */
export function computePaneDropRegion(
	clientX: number,
	clientY: number,
	bodyRect: DropRect,
	stackRect: DropRect | undefined
): DropRegion {
	if (stackRect && containsPoint(stackRect, clientX, clientY)) return 'stack';

	return computeDropRegion(...clampInto(bodyRect, clientX, clientY), bodyRect);
}

/**
 * `stack` over the drop region, or over the tab list when `isOwnStack`. Elsewhere an edge or the
 * center of `bodyRect`.
 */
export function computeDragRegion(
	clientX: number,
	clientY: number,
	{ bodyRect, regionRect, tabListRect, isOwnStack }: DragRegionZones
): DropRegion {
	const isOverRegion = regionRect !== undefined && containsPoint(regionRect, clientX, clientY);
	const isOverTabList = tabListRect !== undefined && containsPoint(tabListRect, clientX, clientY);
	if (isOverRegion || (isOwnStack && isOverTabList)) return 'stack';

	return computePaneDropRegion(clientX, clientY, bodyRect, undefined);
}

export function computeNearestEdge(
	clientX: number,
	clientY: number,
	paneRect: DropRect
): EdgeRegion {
	const [offsetX, offsetY] = computeCenterOffset(clientX, clientY, paneRect);
	return computeDominantEdge(offsetX, offsetY);
}

/** The side of `bodyRect` that `stackRect`'s center lies toward, `top` when it lies in the center. */
export function computeStackSide(stackRect: DropRect, bodyRect: DropRect): EdgeRegion {
	const region = computeDropRegion(...clampInto(bodyRect, ...computeCenter(stackRect)), bodyRect);
	return region === 'center' ? 'top' : region;
}

/**
 * The number of tabs whose center lies left of `clientX`. Pass the tabs' layout rects, without the
 * transforms of a running animation.
 */
export function computeInsertionIndex(clientX: number, tabRects: readonly DropRect[]): number {
	return tabRects.filter((rect) => computeCenter(rect)[0] < clientX).length;
}

function computeCenter(rect: DropRect): [number, number] {
	return [rect.left + rect.width * CENTER_FRACTION, rect.top + rect.height * CENTER_FRACTION];
}

// Each offset runs from -0.5 at the left or top edge to 0.5 at the right or bottom edge.
function computeCenterOffset(clientX: number, clientY: number, rect: DropRect): [number, number] {
	return [
		(clientX - rect.left) / rect.width - CENTER_FRACTION,
		(clientY - rect.top) / rect.height - CENTER_FRACTION
	];
}

function clampInto(rect: DropRect, clientX: number, clientY: number): [number, number] {
	return [
		Math.min(Math.max(clientX, rect.left), rect.left + rect.width),
		Math.min(Math.max(clientY, rect.top), rect.top + rect.height)
	];
}

// A tie between the axes reads vertical, and a vertical tie reads top.
function computeDominantEdge(offsetX: number, offsetY: number): EdgeRegion {
	if (Math.abs(offsetX) > Math.abs(offsetY)) return offsetX < 0 ? 'left' : 'right';
	return offsetY > 0 ? 'bottom' : 'top';
}
