import type { FloatRect } from '../layout.ts';

export const DEFAULT_FLOAT_MIN_SIZE: FloatSize = { width: 160, height: 120 };

export interface FloatSize {
	width: number;
	height: number;
}

/** Shrinks `minimum` to fit `box`. A box not measured yet, with no size, leaves it unchanged. */
export function fitMinimumToBox(minimum: FloatSize, box: FloatSize): FloatSize {
	if (!isMeasured(box)) return minimum;
	return {
		width: Math.min(minimum.width, box.width),
		height: Math.min(minimum.height, box.height)
	};
}

/**
 * Grows `rect` to `minimum`, then fits it inside `box`, so a box smaller than the minimum still
 * wins. A box not measured yet, with no size, applies only the minimum.
 */
export function clampToBox(rect: FloatRect, box: FloatSize, minimum: FloatSize): FloatRect {
	const width = Math.max(rect.width, minimum.width);
	const height = Math.max(rect.height, minimum.height);
	if (!isMeasured(box)) return { ...rect, width, height };

	const fittedWidth = Math.min(width, box.width);
	const fittedHeight = Math.min(height, box.height);
	return {
		width: fittedWidth,
		height: fittedHeight,
		x: Math.max(0, Math.min(rect.x, box.width - fittedWidth)),
		y: Math.max(0, Math.min(rect.y, box.height - fittedHeight))
	};
}

// A box that has not been measured yet reports no size.
function isMeasured(box: FloatSize): boolean {
	return box.width > 0 && box.height > 0;
}
