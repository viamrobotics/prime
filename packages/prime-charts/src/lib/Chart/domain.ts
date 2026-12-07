import { scaleLinear } from 'd3-scale';
import type { ChartPoint, ChartXValue } from './point.ts';
import { isPlaced, type XToNumber } from './x-scales.ts';

const EMPTY_DOMAIN: MinMax = [0, 1];
const COLLAPSED_DOMAIN_PADDING = 1;

interface DomainSeries {
	readonly hidden: boolean;
	readonly points: readonly ChartPoint<ChartXValue>[];
}

type MinMax = [min: number, max: number];

/**
 * The points the domain reads: those of the visible series, or of every series when all are
 * hidden, so hiding the last series keeps the axes put.
 */
export function collectDomainPoints(series: readonly DomainSeries[]): ChartPoint<ChartXValue>[] {
	const visible = series.filter((entry) => !entry.hidden);
	return (visible.length > 0 ? visible : series).flatMap((entry) => entry.points);
}

/** Whether any series, hidden or not, has a placed point. */
export function hasData(series: readonly DomainSeries[], toNumber: XToNumber): boolean {
	for (const entry of series) {
		for (const point of entry.points) {
			if (isPlaced(point, toNumber)) return true;
		}
	}

	return false;
}

/**
 * A given `min` or `max` is used exactly, and an end left out comes from the points' x values.
 * A collapsed data range widens by 1 on each side from the data, and no placeable x gives `[0, 1]`.
 */
export function computeXDomain(
	points: readonly ChartPoint<ChartXValue>[],
	toNumber: XToNumber,
	min?: Date | number,
	max?: Date | number
): MinMax {
	const [dataMin, dataMax] = computeExtent(points.map((point) => toNumber(point.x)));
	const lower = min === undefined ? dataMin : toNumber(min);
	const upper = max === undefined ? dataMax : toNumber(max);
	return widen([lower, upper], min !== undefined, max !== undefined);
}

/**
 * A given `min` or `max` is used exactly, and an end from the data is niced.
 *
 * @param tickCount The y axis's tick count, so a niced end lands on a drawn tick.
 */
export function computeYDomain(
	points: readonly ChartPoint<ChartXValue>[],
	toNumber: XToNumber,
	min?: number,
	max?: number,
	tickCount?: number
): MinMax {
	const values = points.flatMap((point) =>
		point.y !== null && isPlaced(point, toNumber) ? [point.y] : []
	);

	const [dataMin, dataMax] = widen(computeExtent(values));
	const [niceMin, niceMax] = scaleLinear().domain([dataMin, dataMax]).nice(tickCount).domain();
	return widen([min ?? niceMin, max ?? niceMax], min !== undefined, max !== undefined);
}

function computeExtent(values: Iterable<number>): MinMax {
	let min = Infinity;
	let max = -Infinity;
	for (const value of values) {
		if (!Number.isFinite(value)) continue;
		if (value < min) min = value;
		if (value > max) max = value;
	}

	if (min > max) return EMPTY_DOMAIN;
	return [min, max];
}

// A single value would collapse the scale, so an end from the data is widened to keep a lone
// point inside the plot. A given end stays where it was given.
function widen([min, max]: MinMax, isMinGiven = false, isMaxGiven = false): MinMax {
	if (min !== max) return [min, max];
	return [
		isMinGiven ? min : min - COLLAPSED_DOMAIN_PADDING,
		isMaxGiven ? max : max + COLLAPSED_DOMAIN_PADDING
	];
}
