import { describe, expect, it } from 'vitest';
import {
	findFirstPoint,
	isAvailable,
	isNavigationKey,
	findNearestPoint,
	step,
	type NavigationSeries
} from '../navigation.ts';
import { X_SCALES, type XWindow } from '../x-scales.ts';
import { MINUTE } from '../../../../test/time.ts';

const STRING_X = '1970-01-01T00:01:00Z';

const FIXTURE_REACH = 1000;
const everything = buildXWindow(-FIXTURE_REACH, FIXTURE_REACH);

const plot = { x: (time: number) => time / MINUTE, y: (value: number) => value };

function buildSeries(
	values: (number | null)[],
	hidden = false,
	times?: number[]
): NavigationSeries {
	return {
		hidden,
		points: values.map((y, index) => ({ x: (times?.[index] ?? index) * MINUTE, y }))
	};
}

function buildXWindow(from: number, to: number): XWindow {
	return {
		domain: [from * MINUTE, to * MINUTE],
		toNumber: X_SCALES.time.toNumber
	};
}

function buildWithStringX(): NavigationSeries {
	return {
		hidden: false,
		points: [
			{ x: 0, y: 1 },
			{ x: STRING_X, y: 2 },
			{ x: 2 * MINUTE, y: 3 }
		]
	};
}

function buildHiddenSkipping() {
	const top = buildSeries([1, 2]);
	const bottom = buildSeries([5, 6]);
	return { top, bottom, all: [top, buildSeries([3, 4], true), buildSeries([null, null]), bottom] };
}

describe('findNearestPoint', () => {
	it('picks the point nearest the pointer in the nearer series by y', () => {
		const low = buildSeries([0, 0, 0]);
		const high = buildSeries([10, 10, 10]);
		expect(findNearestPoint([low, high], [1.2, 9], plot, everything)).toEqual({
			series: high,
			index: 1
		});
	});

	it('picks the point nearest the pointer in the series nearer by x', () => {
		const low = buildSeries([0, 0, 0]);
		const high = buildSeries([10, 10, 10]);
		expect(findNearestPoint([low, high], [1.8, 1], plot, everything)).toEqual({
			series: low,
			index: 2
		});
	});

	it('is not steered by an unplaceable x among placed points', () => {
		const invalid = { x: new Date(Number.NaN), y: 0 };
		const mixed: NavigationSeries = {
			hidden: false,
			points: [
				{ x: 1 * MINUTE, y: 0 },
				{ x: 2 * MINUTE, y: 0 },
				{ x: 3 * MINUTE, y: 0 },
				invalid,
				{ x: 5 * MINUTE, y: 0 },
				{ x: 6 * MINUTE, y: 0 },
				{ x: 7 * MINUTE, y: 0 }
			]
		};

		expect(findNearestPoint([mixed], [6.4, 0], plot, everything)).toEqual({
			series: mixed,
			index: 5
		});
	});

	it('skips gaps and lands on the point before them when the pointer is nearer it', () => {
		const gapped = buildSeries([0, null, null, 3]);
		expect(findNearestPoint([gapped], [1.4, 0], plot, everything)).toEqual({
			series: gapped,
			index: 0
		});
	});

	it('skips gaps and lands on the point after them when the pointer is nearer it', () => {
		const gapped = buildSeries([0, null, null, 3]);
		expect(findNearestPoint([gapped], [1.6, 0], plot, everything)).toEqual({
			series: gapped,
			index: 3
		});
	});

	it('skips a point with a parseable string x like a gap', () => {
		const mixed = buildWithStringX();
		expect(findNearestPoint([mixed], [0.9, 2], plot, everything)).toEqual({
			series: mixed,
			index: 0
		});
	});

	it('lands on the placed point nearest the pointer past a string x point', () => {
		const mixed = buildWithStringX();
		expect(findNearestPoint([mixed], [1.2, 3], plot, everything)).toEqual({
			series: mixed,
			index: 2
		});
	});

	it('skips hidden series', () => {
		const low = buildSeries([0, 0, 0]);
		const high = buildSeries([10, 10, 10], true);
		expect(findNearestPoint([low, high], [1, 10], plot, everything)).toEqual({
			series: low,
			index: 1
		});
	});

	it('finds nothing without a visible point', () => {
		expect(findNearestPoint([buildSeries([null, null])], [0, 0], plot, everything)).toBeUndefined();
	});

	it('finds nothing without a pointer position', () => {
		expect(
			findNearestPoint([buildSeries([1, 2])], [Number.NaN, Number.NaN], plot, everything)
		).toBeUndefined();
	});
});

describe('findFirstPoint', () => {
	it('starts at the first drawable point of the first visible series with one', () => {
		const hidden = buildSeries([1, 2], true);
		const empty = buildSeries([null, null]);
		const gapped = buildSeries([null, 5, 6]);
		expect(findFirstPoint([hidden, empty, gapped], plot, everything)).toEqual({
			series: gapped,
			index: 1
		});
	});

	it('finds nothing when every series is hidden or without a point', () => {
		const hidden = buildSeries([1, 2], true);
		const empty = buildSeries([null, null]);
		expect(findFirstPoint([hidden, empty], plot, everything)).toBeUndefined();
	});

	it('starts past a leading point with a parseable string x', () => {
		const leading: NavigationSeries = {
			hidden: false,
			points: [
				{ x: STRING_X, y: 1 },
				{ x: 2 * MINUTE, y: 2 }
			]
		};

		expect(findFirstPoint([leading], plot, everything)).toEqual({ series: leading, index: 1 });
	});
});

describe('isAvailable', () => {
	it('keeps a drawable point of a visible series', () => {
		const shown = buildSeries([1, null]);
		expect(isAvailable([shown], { series: shown, index: 0 }, everything), 'a drawn point').toBe(
			true
		);
	});

	it('drops a gapped point', () => {
		const shown = buildSeries([1, null]);
		expect(isAvailable([shown], { series: shown, index: 1 }, everything), 'a gap').toBe(false);
	});

	it('drops an index past the end of the points', () => {
		const shown = buildSeries([1, null]);
		expect(isAvailable([shown], { series: shown, index: 2 }, everything), 'past the end').toBe(
			false
		);
	});

	it('drops a point of a hidden series', () => {
		const hidden = buildSeries([1], true);
		expect(isAvailable([hidden], { series: hidden, index: 0 }, everything), 'hidden').toBe(false);
	});

	it('drops a point of a removed series', () => {
		const shown = buildSeries([1, null]);
		expect(isAvailable([], { series: shown, index: 0 }, everything), 'removed').toBe(false);
	});

	it('drops a point with a parseable string x', () => {
		const mixed = buildWithStringX();
		expect(isAvailable([mixed], { series: mixed, index: 1 }, everything), 'string x').toBe(false);
	});
});

describe('step', () => {
	const long = buildSeries(Array.from({ length: 25 }, (_, index) => index));

	it.each([
		['ArrowRight', 5, 6],
		['ArrowLeft', 5, 4],
		['ArrowRight', 24, 24],
		['ArrowLeft', 0, 0],
		['Home', 5, 0],
		['End', 5, 24],
		['PageDown', 5, 7],
		['PageUp', 5, 3],
		['PageDown', 23, 24],
		['PageUp', 1, 0]
	] as const)('moves %s from %i to %i', (key, from, to) => {
		expect(step([long], { series: long, index: from }, key, plot, everything)).toEqual({
			series: long,
			index: to
		});
	});

	it('pages by at least one point', () => {
		const short = buildSeries([1, 2, 3]);
		expect(step([short], { series: short, index: 0 }, 'PageDown', plot, everything).index).toBe(1);
	});

	const gapped = buildSeries([null, 1, null, null, 4, null]);

	it.each([
		['ArrowRight', 1, 4],
		['ArrowLeft', 4, 1],
		['Home', 4, 1],
		['End', 1, 4]
	] as const)('steps over gaps with %s from %i to %i', (key, from, to) => {
		expect(step([gapped], { series: gapped, index: from }, key, plot, everything).index).toBe(to);
	});

	it('steps over a point with a parseable string x with ArrowRight', () => {
		const mixed = buildWithStringX();
		expect(step([mixed], { series: mixed, index: 0 }, 'ArrowRight', plot, everything).index).toBe(
			2
		);
	});

	it('steps over a point with a parseable string x with ArrowLeft', () => {
		const mixed = buildWithStringX();
		expect(step([mixed], { series: mixed, index: 2 }, 'ArrowLeft', plot, everything).index).toBe(0);
	});

	it('moves down to the next series at the point nearest in time', () => {
		const top = buildSeries([1, 2, 3, 4, 5]);
		const bottom = buildSeries([6, 7, 8], false, [0, 2.9, 4]);
		expect(step([top, bottom], { series: top, index: 3 }, 'ArrowDown', plot, everything)).toEqual({
			series: bottom,
			index: 1
		});
	});

	it('moves up to the previous series at the point nearest in time', () => {
		const top = buildSeries([1, 2, 3, 4, 5]);
		const bottom = buildSeries([6, 7, 8], false, [0, 2.9, 4]);
		expect(step([top, bottom], { series: bottom, index: 1 }, 'ArrowUp', plot, everything)).toEqual({
			series: top,
			index: 3
		});
	});

	it('moves vertically past a point with a parseable string x in the target', () => {
		const top = buildSeries([1, 2, 3]);
		const mixed = buildWithStringX();
		expect(step([top, mixed], { series: top, index: 1 }, 'ArrowDown', plot, everything)).toEqual({
			series: mixed,
			index: 0
		});
	});

	it('skips hidden series and series without a point going down', () => {
		const { top, bottom, all } = buildHiddenSkipping();
		expect(step(all, { series: top, index: 1 }, 'ArrowDown', plot, everything)).toEqual({
			series: bottom,
			index: 1
		});
	});

	it('skips hidden series and series without a point going up', () => {
		const { top, bottom, all } = buildHiddenSkipping();
		expect(step(all, { series: bottom, index: 0 }, 'ArrowUp', plot, everything)).toEqual({
			series: top,
			index: 0
		});
	});

	it('stays in the first series on ArrowUp', () => {
		const top = buildSeries([1]);
		const bottom = buildSeries([2]);
		expect(step([top, bottom], { series: top, index: 0 }, 'ArrowUp', plot, everything).series).toBe(
			top
		);
	});

	it('stays in the last series on ArrowDown', () => {
		const top = buildSeries([1]);
		const bottom = buildSeries([2]);
		expect(
			step([top, bottom], { series: bottom, index: 0 }, 'ArrowDown', plot, everything).series
		).toBe(bottom);
	});
});

describe('inside the x window', () => {
	const long = buildSeries(Array.from({ length: 25 }, (_, index) => index));
	const cut = buildXWindow(5, 15);

	it('starts first focus on the first point inside', () => {
		expect(findFirstPoint([long], plot, cut)).toEqual({ series: long, index: 5 });
	});

	it('starts first focus on a point exactly on the window start', () => {
		expect(findFirstPoint([long], plot, buildXWindow(3, 4))?.index).toBe(3);
	});

	it('skips a series wholly outside on first focus', () => {
		const outside = buildSeries([1, 2], false, [30, 31]);
		expect(findFirstPoint([outside, long], plot, cut)).toEqual({ series: long, index: 5 });
	});

	it('reads a reversed domain as its ordered ends', () => {
		const reversed = { ...cut, domain: [15 * MINUTE, 5 * MINUTE] } as const;
		expect(findFirstPoint([long], plot, reversed)?.index).toBe(5);
	});

	it.each([
		['Home', 10, 5],
		['End', 10, 15],
		['ArrowLeft', 5, 5],
		['ArrowRight', 15, 15],
		['ArrowLeft', 6, 5],
		['ArrowRight', 14, 15]
	] as const)('moves %s from %i to %i without leaving the window', (key, from, to) => {
		expect(step([long], { series: long, index: from }, key, plot, cut).index).toBe(to);
	});

	it('pages down within the window only', () => {
		expect(
			step([long], { series: long, index: 18 }, 'PageDown', plot, buildXWindow(0, 19)).index
		).toBe(19);
	});

	it('pages up within the window only', () => {
		expect(
			step([long], { series: long, index: 6 }, 'PageUp', plot, buildXWindow(5, 24)).index
		).toBe(5);
	});

	it('keeps the point when it is itself outside the window', () => {
		expect(step([long], { series: long, index: 20 }, 'ArrowLeft', plot, cut).index).toBe(20);
	});

	it('picks the inside point when the pointer is at the left plot edge', () => {
		const line = buildSeries([0, 0, 0, 0, 0]);
		expect(findNearestPoint([line], [0.2, 0], plot, buildXWindow(1, 3))).toEqual({
			series: line,
			index: 1
		});
	});

	it('picks the inside point when the pointer is at the right plot edge', () => {
		const line = buildSeries([0, 0, 0, 0, 0]);
		expect(findNearestPoint([line], [3.8, 0], plot, buildXWindow(1, 3))).toEqual({
			series: line,
			index: 3
		});
	});

	it('finds nothing from a series wholly outside the window', () => {
		const outside = buildSeries([0, 0], false, [30, 31]);
		expect(findNearestPoint([outside], [30, 0], plot, cut)).toBeUndefined();
	});

	it('lets ArrowDown skip a series wholly outside the window', () => {
		const top = buildSeries([1, 2, 3]);
		const outside = buildSeries([4, 5], false, [30, 31]);
		const bottom = buildSeries([6, 7, 8]);
		expect(
			step([top, outside, bottom], { series: top, index: 1 }, 'ArrowDown', plot, buildXWindow(0, 2))
		).toEqual({
			series: bottom,
			index: 1
		});
	});

	it('lets ArrowUp skip a series wholly outside the window', () => {
		const top = buildSeries([1, 2, 3]);
		const outside = buildSeries([4, 5], false, [30, 31]);
		const bottom = buildSeries([6, 7, 8]);
		expect(
			step(
				[top, outside, bottom],
				{ series: bottom, index: 1 },
				'ArrowUp',
				plot,
				buildXWindow(0, 2)
			)
		).toEqual({
			series: top,
			index: 1
		});
	});

	it('lets ArrowDown skip a series with points on both sides and none inside', () => {
		const top = buildSeries([1, 2, 3]);
		const straddling = buildSeries([4, 5], false, [-5, 10]);
		const bottom = buildSeries([6, 7, 8]);
		expect(
			step(
				[top, straddling, bottom],
				{ series: top, index: 0 },
				'ArrowDown',
				plot,
				buildXWindow(0, 2)
			).series
		).toBe(bottom);
	});

	it('lets ArrowUp skip a series with points on both sides and none inside', () => {
		const top = buildSeries([1, 2, 3]);
		const straddling = buildSeries([4, 5], false, [-5, 10]);
		const bottom = buildSeries([6, 7, 8]);
		expect(
			step(
				[top, straddling, bottom],
				{ series: bottom, index: 0 },
				'ArrowUp',
				plot,
				buildXWindow(0, 2)
			).series
		).toBe(top);
	});

	it('finds no pointer point in a series with points on both sides and none inside', () => {
		const straddling = buildSeries([4, 5], false, [-5, 10]);
		expect(findNearestPoint([straddling], [0, 4], plot, buildXWindow(0, 2))).toBeUndefined();
	});

	it('moves ArrowDown to the target point nearest in time inside the window when the nearest overall is outside', () => {
		const top = buildSeries(Array.from({ length: 25 }, (_, index) => index));
		const lower = buildSeries([1, 2, 3], false, [4, 7, 30]);
		expect(
			step([top, lower], { series: top, index: 5 }, 'ArrowDown', plot, buildXWindow(5, 15))
		).toEqual({
			series: lower,
			index: 1
		});
	});

	it('moves ArrowUp to the target point nearest in time inside the window when the nearest overall is outside', () => {
		const upper = buildSeries([1, 2, 3], false, [4, 7, 30]);
		const bottom = buildSeries(Array.from({ length: 25 }, (_, index) => index));
		expect(
			step([upper, bottom], { series: bottom, index: 5 }, 'ArrowUp', plot, buildXWindow(5, 15))
		).toEqual({
			series: upper,
			index: 1
		});
	});

	it('counts a point exactly on the window end as inside going to the end', () => {
		const line = buildSeries([1, 2, 3, 4]);
		expect(step([line], { series: line, index: 1 }, 'End', plot, buildXWindow(1, 2)).index).toBe(2);
	});

	it('counts a point exactly on the window start as inside going home', () => {
		const line = buildSeries([1, 2, 3, 4]);
		expect(step([line], { series: line, index: 2 }, 'Home', plot, buildXWindow(1, 2)).index).toBe(
			1
		);
	});

	it('keeps a point the window still contains', () => {
		const line = buildSeries([1, 2, 3]);
		expect(isAvailable([line], { series: line, index: 2 }, buildXWindow(0, 2)), 'on the end').toBe(
			true
		);
	});

	it('drops a point past the window end', () => {
		const line = buildSeries([1, 2, 3]);
		expect(
			isAvailable([line], { series: line, index: 2 }, buildXWindow(0, 1.5)),
			'past the end'
		).toBe(false);
	});

	it('drops a point before the window start', () => {
		const line = buildSeries([1, 2, 3]);
		expect(
			isAvailable([line], { series: line, index: 0 }, buildXWindow(0.5, 2)),
			'before the start'
		).toBe(false);
	});
});

describe('on either x scale direction', () => {
	const line = buildSeries([0, 0, 0, 0, 0]);
	const ordered = { x: (time: number) => time / MINUTE, y: (value: number) => value };
	const reversed = { x: (time: number) => 4 - time / MINUTE, y: (value: number) => value };

	it.each([
		[3, 1],
		[3.8, 0],
		[0.9, 3],
		[0.2, 4],
		[2.4, 2]
	] as const)(
		'picks the point under the pointer at %s on a reversed scale as %i',
		(pixel, index) => {
			expect(findNearestPoint([line], [pixel, 0], reversed, buildXWindow(4, 0))).toEqual({
				series: line,
				index
			});
		}
	);

	it.each([
		[1, 1],
		[0.2, 0],
		[3.1, 3],
		[3.8, 4],
		[1.6, 2]
	] as const)(
		'picks the point under the pointer at %s on an ordered scale as %i',
		(pixel, index) => {
			expect(findNearestPoint([line], [pixel, 0], ordered, buildXWindow(0, 4))).toEqual({
				series: line,
				index
			});
		}
	);

	it('skips gaps on a reversed scale', () => {
		const gapped = buildSeries([0, null, null, 3, 0]);
		expect(findNearestPoint([gapped], [2.6, 0], reversed, buildXWindow(4, 0))).toEqual({
			series: gapped,
			index: 0
		});
	});

	it('stays inside a reversed window at its edge', () => {
		expect(findNearestPoint([line], [3.8, 0], reversed, buildXWindow(3, 1))).toEqual({
			series: line,
			index: 1
		});
	});

	const long = buildSeries(Array.from({ length: 25 }, (_, index) => index));
	const reversedLong = { x: (time: number) => 24 - time / MINUTE, y: (value: number) => value };

	it.each([
		['ArrowRight', 10, 9],
		['ArrowLeft', 10, 11],
		['Home', 10, 24],
		['End', 10, 0],
		['PageDown', 10, 8],
		['PageUp', 10, 12],
		['ArrowRight', 0, 0],
		['ArrowLeft', 24, 24],
		['PageDown', 1, 0],
		['PageUp', 23, 24]
	] as const)('moves %s from %i to %i in screen order on a reversed scale', (key, from, to) => {
		expect(
			step([long], { series: long, index: from }, key, reversedLong, buildXWindow(24, 0)).index
		).toBe(to);
	});

	it.each([
		['reversed', reversedLong, buildXWindow(24, 0), 24],
		['ordered', plot, buildXWindow(0, 24), 0]
	] as const)(
		'starts first focus on the leftmost drawn point with the scale %s',
		(_direction, position, xWindow, index) => {
			expect(findFirstPoint([long], position, xWindow)).toEqual({ series: long, index });
		}
	);

	it('moves ArrowDown to the point nearest in time on a reversed scale', () => {
		const top = buildSeries([1, 2, 3, 4, 5]);
		const bottom = buildSeries([6, 7, 8], false, [0, 2.9, 4]);
		expect(
			step([top, bottom], { series: top, index: 3 }, 'ArrowDown', reversed, buildXWindow(4, 0))
		).toEqual({
			series: bottom,
			index: 1
		});
	});
});

describe('isNavigationKey', () => {
	it('accepts the navigation keys only', () => {
		const keys = ['ArrowUp', 'PageDown', 'Home', 'Escape', 'Enter', 'a', 'toString'];
		expect(keys.filter(isNavigationKey)).toEqual(['ArrowUp', 'PageDown', 'Home']);
	});
});
