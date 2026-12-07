import { describe, expect, it } from 'vitest';
import { mergeSeriesRows } from '../table.ts';
import { X_SCALES } from '../x-scales.ts';
import { MINUTE } from '../../../../test/time.ts';

const toNumber = X_SCALES.time.toNumber;

function buildDate(minutes: number) {
	return new Date(minutes * MINUTE);
}

function buildXWindow(from: number, to: number) {
	return {
		domain: [from * MINUTE, to * MINUTE] as const,
		toNumber
	};
}

describe('mergeSeriesRows', () => {
	it('merges the series on x and leaves undefined where a series has no point', () => {
		const series = [
			{
				points: [
					{ x: buildDate(0), y: 1 },
					{ x: buildDate(1), y: 2 }
				]
			},
			{
				points: [
					{ x: buildDate(0), y: 10 },
					{ x: buildDate(2), y: 30 }
				]
			}
		];

		const rows = mergeSeriesRows(series, buildXWindow(0, 2));

		expect(rows).toEqual([
			{ time: 0, values: [1, 10] },
			{ time: MINUTE, values: [2, undefined] },
			{ time: 2 * MINUTE, values: [undefined, 30] }
		]);
	});

	it('orders the rows by ascending x whatever the point order', () => {
		const series = [
			{
				points: [
					{ x: buildDate(2), y: 3 },
					{ x: buildDate(0), y: 1 }
				]
			}
		];

		const rows = mergeSeriesRows(series, buildXWindow(0, 2));

		expect(rows).toEqual([
			{ time: 0, values: [1] },
			{ time: 2 * MINUTE, values: [3] }
		]);
	});

	it('keeps the first point of a series at a repeated x', () => {
		const series = [
			{
				points: [
					{ x: buildDate(0), y: 1 },
					{ x: buildDate(0), y: 9 }
				]
			}
		];

		const rows = mergeSeriesRows(series, buildXWindow(0, 1));

		expect(rows).toEqual([{ time: 0, values: [1] }]);
	});

	it.each([
		{ kind: 'a gap', point: { x: buildDate(1), y: null } },
		{ kind: 'a non-finite y', point: { x: buildDate(1), y: Infinity } },
		{ kind: 'a string x', point: { x: 'cell', y: 2 } },
		{ kind: 'an invalid Date', point: { x: new Date(Number.NaN), y: 2 } }
	])('makes no row for $kind', ({ point }) => {
		const series = [{ points: [{ x: buildDate(0), y: 1 }, point] }];

		const rows = mergeSeriesRows(series, buildXWindow(0, 2));

		expect(rows).toEqual([{ time: 0, values: [1] }]);
	});

	it.each([
		{ order: 'ascending', from: 1, to: 2 },
		{ order: 'descending', from: 2, to: 1 }
	])('keeps the points on an $order window bound and drops those outside', ({ from, to }) => {
		const series = [
			{ points: [0, 1, 2, 3].map((minute) => ({ x: buildDate(minute), y: minute })) }
		];

		const rows = mergeSeriesRows(series, buildXWindow(from, to));

		expect(rows).toEqual([
			{ time: MINUTE, values: [1] },
			{ time: 2 * MINUTE, values: [2] }
		]);
	});

	it('gives no rows for no series', () => {
		const rows = mergeSeriesRows([], buildXWindow(0, 1));

		expect(rows).toEqual([]);
	});
});
