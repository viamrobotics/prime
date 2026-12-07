/** The tick mark length, in pixels. */
export const TICK_SIZE = 6;

const Y_TICK_LABEL_SPACE = 4;

/** Pixels from the y axis line to its labels: the tick marks, then a space. */
export const Y_LABEL_GAP = TICK_SIZE + Y_TICK_LABEL_SPACE;

const X_TICK_SPACING = 80;
const Y_TICK_SPACING = 40;
const MIN_TICK_COUNT = 2;

// Edge labels wider than the box can only overflow, so the overhang takes at most this share of
// the room the other parts leave, and the drawing keeps the rest.
const MAX_OVERHANG_SHARE = 0.5;

const NO_OVERHANG: Overhang = { left: 0, right: 0 };

interface EdgeLabel {
	// The tick's place along the drawing width, from 0 at its left end to 1 at its right end.
	readonly fraction: number;
	readonly width: number;
}

interface EdgeOverhangInput {
	readonly containerWidth: number;
	// The padding the plot's other parts reserve on each side.
	readonly left: number;
	readonly right: number;
	readonly first: EdgeLabel;
	readonly last: EdgeLabel;
}

interface Overhang {
	readonly left: number;
	readonly right: number;
}

type OtherPadding = Pick<EdgeOverhangInput, 'containerWidth' | 'left' | 'right'>;

/** One tick per 80 pixels of `width`, at least 2. */
export function countXTicks(width: number): number {
	return Math.max(MIN_TICK_COUNT, Math.floor(width / X_TICK_SPACING));
}

/** One tick per 40 pixels of `height`, at least 2. */
export function countYTicks(height: number): number {
	return Math.max(MIN_TICK_COUNT, Math.floor(height / Y_TICK_SPACING));
}

/**
 * The least padding that keeps the first label's left edge and the last label's right edge in the
 * box, where the plot reserves the larger of this and the other parts' padding on each side. The
 * part past the other parts' padding takes at most half the room they leave, and a side that
 * needs no more than they reserve gets 0.
 */
export function computeEdgeOverhang({
	containerWidth,
	left: otherLeft,
	right: otherRight,
	first,
	last
}: EdgeOverhangInput): Overhang {
	const firstFraction = first.fraction;
	const lastFractionFromRight = 1 - last.fraction;
	const firstHalf = first.width / 2;
	const lastHalf = last.width / 2;
	if (![firstFraction, lastFractionFromRight, firstHalf, lastHalf].every(Number.isFinite)) {
		return NO_OVERHANG;
	}

	// The left padding that puts the first label's left edge on the box's, for a right padding.
	function solveLeft(right: number): number {
		return firstFraction < 1
			? (firstHalf - firstFraction * (containerWidth - right)) / (1 - firstFraction)
			: -Infinity;
	}

	function solveRight(left: number): number {
		return lastFractionFromRight < 1
			? (lastHalf - lastFractionFromRight * (containerWidth - left)) / (1 - lastFractionFromRight)
			: -Infinity;
	}

	// Both edges binding at once. Two distinct ticks have a positive spread, and one tick has none.
	const spread = last.fraction - first.fraction;
	const bothBinding =
		spread > 0
			? ((firstHalf - firstFraction * containerWidth) * (1 - lastFractionFromRight) +
					firstFraction * (lastHalf - lastFractionFromRight * containerWidth)) /
				spread
			: -Infinity;

	const left = Math.max(otherLeft, solveLeft(otherRight), bothBinding);
	const right = Math.max(otherRight, solveRight(left));
	return capOverhang({ containerWidth, left: otherLeft, right: otherRight }, left, right);
}

// Scales the overhang past the other parts' padding down to the share of the room it may take.
function capOverhang(
	{ containerWidth, left: otherLeft, right: otherRight }: OtherPadding,
	left: number,
	right: number
): Overhang {
	const extraLeft = left - otherLeft;
	const extraRight = right - otherRight;
	const room = Math.max(0, containerWidth - otherLeft - otherRight);
	const extra = extraLeft + extraRight;
	const scale = extra > 0 ? Math.min(1, (MAX_OVERHANG_SHARE * room) / extra) : 0;

	return {
		left: extraLeft > 0 ? otherLeft + extraLeft * scale : 0,
		right: extraRight > 0 ? otherRight + extraRight * scale : 0
	};
}
