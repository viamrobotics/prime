import { describe, expect, it } from 'vitest';

import {
	type Bounds,
	clamp,
	countLongestValueCharacters,
	settle,
	resolveStartingValue,
	resolveStepMultiplier,
	computeStepTarget
} from '../number-step.ts';

const unbounded: Bounds = { min: undefined, max: undefined };
const zeroToTen: Bounds = { min: 0, max: 10 };

describe('resolveStepMultiplier', () => {
	it.each([
		{ keys: 'no modifier', shiftKey: false, altKey: false, expected: 1 },
		{ keys: 'Shift', shiftKey: true, altKey: false, expected: 10 },
		{ keys: 'Alt', shiftKey: false, altKey: true, expected: 0.1 },
		{ keys: 'Shift and Alt together', shiftKey: true, altKey: true, expected: 10 }
	])('multiplies the step by $expected for $keys', ({ shiftKey, altKey, expected }) => {
		const multiplier = resolveStepMultiplier({ shiftKey, altKey });

		expect(multiplier).toBe(expected);
	});
});

describe('clamp', () => {
	it.each([
		{ amount: 12, bounds: zeroToTen, expected: 10, rule: 'lowers a value above max to max' },
		{ amount: -3, bounds: zeroToTen, expected: 0, rule: 'raises a value below min to min' },
		{ amount: 7, bounds: zeroToTen, expected: 7, rule: 'keeps a value inside the bounds' },
		{
			amount: -500,
			bounds: { min: undefined, max: 10 },
			expected: -500,
			rule: 'leaves a missing min open'
		},
		{
			amount: 500,
			bounds: { min: 0, max: undefined },
			expected: 500,
			rule: 'leaves a missing max open'
		}
	])('$rule', ({ amount, bounds, expected }) => {
		const clamped = clamp(amount, bounds);

		expect(clamped).toBe(expected);
	});
});

describe('settle', () => {
	it.each([
		{
			amount: 0.2 + 0.1,
			step: 0.1,
			multiplier: 1,
			expected: 0.3,
			rule: 'drops float residue at the step decimals'
		},
		{
			amount: 0.3 + 1,
			step: 0.1,
			multiplier: 10,
			expected: 1.3,
			rule: "keeps a fractional step's decimals under Shift"
		},
		{
			amount: 5 + 0.1,
			step: 1,
			multiplier: 0.1,
			expected: 5.1,
			rule: 'adds a decimal for an Alt step on a whole step'
		},
		{
			amount: 0.2 + 0.01,
			step: 0.1,
			multiplier: 0.1,
			expected: 0.21,
			rule: 'adds a decimal for an Alt step on a fractional step'
		},
		{
			amount: 1.26,
			step: 0.5,
			multiplier: 1,
			expected: 1.3,
			rule: 'rounds to decimal places, not to a multiple of the step'
		},
		{
			amount: 2 / 3,
			step: 1 / 3,
			multiplier: 1,
			expected: 0.666666666666667,
			rule: 'caps a step with endless decimals at 15 places'
		}
	])('$rule', ({ amount, step, multiplier, expected }) => {
		const settled = settle(amount, step, multiplier, unbounded);

		expect(settled).toBe(expected);
	});

	it('clamps the settled value to the bounds', () => {
		const settled = settle(12.34, 0.1, 1, zeroToTen);

		expect(settled).toBe(10);
	});
});

describe('computeStepTarget', () => {
	it.each([
		{
			from: 5,
			direction: 1,
			step: 1,
			multiplier: 1,
			expected: 6,
			rule: 'moves a grid value one step'
		},
		{
			from: 5,
			direction: -1,
			step: 1,
			multiplier: 1,
			expected: 4,
			rule: 'moves a grid value down one step'
		},
		{
			from: 7.5,
			direction: 1,
			step: 1,
			multiplier: 1,
			expected: 8,
			rule: 'snaps an off-grid value up to the next step'
		},
		{
			from: 7.5,
			direction: -1,
			step: 1,
			multiplier: 1,
			expected: 7,
			rule: 'snaps an off-grid value down to the previous step'
		},
		{
			from: -7.5,
			direction: 1,
			step: 1,
			multiplier: 1,
			expected: -7,
			rule: 'snaps a negative off-grid value up'
		},
		{
			from: 0.3,
			direction: 1,
			step: 0.1,
			multiplier: 1,
			expected: 0.4,
			rule: 'treats float residue on the grid as on the grid'
		},
		{
			from: 5,
			direction: 1,
			step: 1,
			multiplier: 10,
			expected: 15,
			rule: 'moves a Shift press ten steps from the grid'
		},
		{
			from: 7.5,
			direction: 1,
			step: 1,
			multiplier: 10,
			expected: 17,
			rule: 'snaps, then adds the rest of a Shift reach'
		},
		{
			from: 7.5,
			direction: -1,
			step: 1,
			multiplier: 10,
			expected: -2,
			rule: 'snaps down, then subtracts the rest of a Shift reach'
		},
		{
			from: 5,
			direction: 1,
			step: 1,
			multiplier: 0.1,
			expected: 5.1,
			rule: 'moves an Alt press a tenth of a step'
		},
		{
			from: 5.1,
			direction: 1,
			step: 1,
			multiplier: 0.1,
			expected: 5.2,
			rule: 'does not stall an Alt press on a value the step grid does not hold'
		},
		{
			from: 5.15,
			direction: 1,
			step: 1,
			multiplier: 0.1,
			expected: 5.2,
			rule: 'snaps an Alt press to the finer grid'
		}
	])('$rule', ({ from, direction, step, multiplier, expected }) => {
		const target = computeStepTarget(from, direction, step, multiplier, unbounded);

		expect(settle(target, step, multiplier, unbounded)).toBe(expected);
	});

	it('starts the grid at min', () => {
		const target = computeStepTarget(4, 1, 2, 1, { min: 3, max: undefined });

		expect(target).toBe(5);
	});
});

describe('resolveStartingValue', () => {
	it.each([
		{ value: 4, bounds: zeroToTen, expected: 4, rule: 'starts from the current value' },
		{
			value: 20,
			bounds: zeroToTen,
			expected: 20,
			rule: 'leaves a typed value past max unclamped'
		},
		{
			value: undefined,
			bounds: unbounded,
			expected: 0,
			rule: 'starts an empty unbounded field at 0'
		},
		{
			value: undefined,
			bounds: { min: 3, max: undefined },
			expected: 3,
			rule: 'starts an empty field at min'
		},
		{
			value: undefined,
			bounds: { min: undefined, max: -5 },
			expected: -5,
			rule: 'starts an empty field below 0 at max'
		}
	])('$rule', ({ value, bounds, expected }) => {
		const start = resolveStartingValue(value, bounds);

		expect(start).toBe(expected);
	});
});

describe('countLongestValueCharacters', () => {
	it.each([
		{ min: 0, max: 100, step: 0.1, expected: 5, rule: 'counts max at the step decimals, as 100.0' },
		{
			min: -10,
			max: 5,
			step: 1,
			expected: 3,
			rule: 'counts the minus sign of a longer min, as -10'
		},
		{
			min: 0,
			max: 1,
			step: 0.25,
			expected: 4,
			rule: 'counts two decimals for a quarter step, as 1.00'
		},
		{
			min: 0,
			max: 1,
			step: 0.07,
			expected: 4,
			rule: 'reads a step with float residue, such as 0.07, at its two decimals'
		}
	])('$rule', ({ min, max, step, expected }) => {
		const length = countLongestValueCharacters(min, max, step);

		expect(length).toBe(expected);
	});
});
