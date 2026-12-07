import { clamp } from './clamp.ts';

const POINT_GAP = 12;

interface Position {
	readonly x: number;
	readonly y: number;
}

interface Size {
	readonly width: number;
	readonly height: number;
}

interface Placement {
	readonly left: number;
	readonly top: number;
}

/**
 * Right of and above the point, flipped to the other side where it would leave the plot, then
 * clamped inside it. Returns the readout's top left corner in the plot's pixels.
 */
export function placeReadout(point: Position, readout: Size, plot: Size): Placement {
	const right = point.x + POINT_GAP;
	const left = right + readout.width > plot.width ? point.x - POINT_GAP - readout.width : right;
	const above = point.y - POINT_GAP - readout.height;
	const top = above < 0 ? point.y + POINT_GAP : above;
	return {
		left: clamp(left, 0, plot.width - readout.width),
		top: clamp(top, 0, plot.height - readout.height)
	};
}
