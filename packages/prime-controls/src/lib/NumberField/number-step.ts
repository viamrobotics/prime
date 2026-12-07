const MAX_DECIMALS = 15;
const DECIMAL_TOLERANCE = 1e-9;
const SHIFT_MULTIPLIER = 10;
const ALT_MULTIPLIER = 0.1;

/** Inclusive limits. An `undefined` side is unbounded. */
export interface Bounds {
	min: number | undefined;
	max: number | undefined;
}

export type Modifiers = Pick<KeyboardEvent, 'shiftKey' | 'altKey'>;

/** 10 with Shift, 0.1 with Alt, otherwise 1. Shift wins when both are held. */
export function resolveStepMultiplier({ shiftKey, altKey }: Modifiers) {
	if (shiftKey) return SHIFT_MULTIPLIER;
	if (altKey) return ALT_MULTIPLIER;
	return 1;
}

/** The character count of the longest value a range shows: `min` or `max` at the step's decimal places. */
export function countLongestValueCharacters(min: number, max: number, step: number) {
	const decimals = countDecimals(step);
	return Math.max(min.toFixed(decimals).length, max.toFixed(decimals).length);
}

export function clamp(amount: number, { min, max }: Bounds) {
	return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, amount));
}

/**
 * Rounds `amount` to the step's decimal places, or the multiplied step's when it has more, then
 * clamps it to `bounds`. A Shift step on a fractional step keeps the base step's places, so 0.3
 * plus 1 stays 1.3.
 */
export function settle(amount: number, step: number, multiplier: number, bounds: Bounds) {
	const decimals = Math.max(countDecimals(step), countDecimals(step * multiplier));
	const factor = 10 ** decimals;
	return clamp(Math.round(amount * factor) / factor, bounds);
}

/**
 * Where a key press from `from` lands before `settle` rounds it. The grid starts at `min`, or 0
 * without one. It matches the stepper buttons, so 7.5 at step 1 goes to 8 or 7. A Shift press adds
 * the rest of its larger reach after the snap, and an Alt press snaps to the finer grid it moves on.
 */
export function computeStepTarget(
	from: number,
	direction: number,
	step: number,
	multiplier: number,
	{ min }: Bounds
) {
	const unit = step * Math.min(multiplier, 1);
	const reach = step * multiplier;
	return stepOnGrid(from, direction, unit, min ?? 0) + direction * (reach - unit);
}

/** The value a step or scrub starts from: `value`, or, when it is `undefined`, `min` or 0 clamped to `bounds`. */
export function resolveStartingValue(value: number | undefined, bounds: Bounds) {
	return value ?? clamp(bounds.min ?? 0, bounds);
}

// Tolerant of binary float residue, so 0.1 * 0.1 counts as two places, not seventeen.
function countDecimals(amount: number) {
	for (let decimals = 0; decimals < MAX_DECIMALS; decimals++) {
		const scaled = amount * 10 ** decimals;
		if (Math.abs(scaled - Math.round(scaled)) < DECIMAL_TOLERANCE) return decimals;
	}

	return MAX_DECIMALS;
}

// The step grid starts at `min`, as the browser's own `stepUp()` has it. A value already on the grid
// moves one `unit`, and an off-grid value snaps to its neighbor in the direction of travel.
function stepOnGrid(from: number, direction: number, unit: number, origin: number) {
	const position = (from - origin) / unit;
	const nearest = Math.round(position);
	if (Math.abs(position - nearest) < DECIMAL_TOLERANCE)
		return origin + (nearest + direction) * unit;

	return origin + (direction > 0 ? Math.ceil(position) : Math.floor(position)) * unit;
}
