import type { FloatRect } from '../layout.ts';
import { clampToBox } from './float-geometry.ts';
import type { FloatSize } from './float-geometry.ts';
import { resizeFloatRect } from './float-resize.ts';

/** Pixels an arrow key moves a window, or resizes it with Alt held. */
export const FLOAT_KEY_STEP = 10;
/** Pixels an arrow key moves or resizes a window with Shift held. */
export const FLOAT_KEY_LARGE_STEP = 100;

const ARROW_DIRECTIONS = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 }
} as const;

export type ArrowKey = keyof typeof ARROW_DIRECTIONS;

export function isArrowKey(key: string): key is ArrowKey {
	return Object.hasOwn(ARROW_DIRECTIONS, key);
}

/** Moves the window `distance` pixels toward the arrow, kept inside `box`. */
export function moveFloatRectByKey(
	rect: FloatRect,
	key: ArrowKey,
	distance: number,
	box: FloatSize,
	minimum: FloatSize
): FloatRect {
	const start = clampToBox(rect, box, minimum);
	const direction = ARROW_DIRECTIONS[key];
	return clampToBox(
		{ ...start, x: start.x + direction.x * distance, y: start.y + direction.y * distance },
		box,
		minimum
	);
}

/**
 * ArrowLeft and ArrowRight move the east edge and ArrowUp and ArrowDown the south edge, so a
 * positive direction grows the window. The other edges stay put.
 */
export function resizeFloatRectByKey(
	rect: FloatRect,
	key: ArrowKey,
	distance: number,
	box: FloatSize,
	minimum: FloatSize
): FloatRect {
	const start = clampToBox(rect, box, minimum);
	const direction = ARROW_DIRECTIONS[key];
	const axis = direction.x === 0 ? 's' : 'e';
	const size = {
		width: start.width + direction.x * distance,
		height: start.height + direction.y * distance
	};

	return resizeFloatRect(start, axis, size, box, minimum);
}
