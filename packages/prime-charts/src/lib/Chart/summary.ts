import { hasData } from './domain.ts';
import { formatSeriesLabel } from './formats.ts';
import type { ChartPoint, ChartXValue } from './point.ts';
import { isInsideWindow, isPlaced, type XToNumber, type XWindow } from './x-scales.ts';

interface SummarySeries {
	readonly name: string;
	readonly unit: string | undefined;
	readonly hidden: boolean;
	readonly points: readonly ChartPoint<ChartXValue>[];
}

interface SummaryInput {
	readonly series: readonly SummarySeries[];
	readonly xWindow: XWindow;
	readonly xMin: Date | number | undefined;
	readonly xMax: Date | number | undefined;
	readonly yMin: number | undefined;
	readonly yMax: number | undefined;
	readonly formatTime: (value: Date) => string;
	readonly formatValue: (value: number) => string;
}

/**
 * The screen-reader summary of the visible series: their labels, time range and value range.
 * Returns `'No data.'` when no series has a placed point, and `'Every series is hidden.'` when
 * none shows.
 */
export function summarizeFigure(input: SummaryInput): string {
	const { series, xWindow, formatTime, formatValue } = input;
	const { toNumber } = xWindow;
	if (!hasData(series, toNumber)) return 'No data.';
	const visible = series.filter((entry) => !entry.hidden);
	if (visible.length === 0) return 'Every series is hidden.';

	const [dataXFrom, dataXTo] = computeRange(collectPlacedXs(visible, toNumber));
	const xFrom = input.xMin === undefined ? dataXFrom : toNumber(input.xMin);
	const xTo = input.xMax === undefined ? dataXTo : toNumber(input.xMax);
	const [dataYFrom, dataYTo] = computeRange(collectWindowedYs(visible, toNumber, xWindow));
	const yFrom = input.yMin ?? dataYFrom;
	const yTo = input.yMax ?? dataYTo;

	const labels = visible.map(formatSeriesLabel).join(', ');
	const parts = [`Series: ${labels}.`];
	if (xFrom !== undefined && xTo !== undefined) {
		parts.push(`Time: ${formatTime(new Date(xFrom))} to ${formatTime(new Date(xTo))}.`);
	}

	if (yFrom !== undefined && yTo !== undefined) {
		parts.push(`Values: ${formatValue(yFrom)} to ${formatValue(yTo)}.`);
	}

	return parts.join(' ');
}

function computeRange(
	values: readonly number[]
): [min: number | undefined, max: number | undefined] {
	let min: number | undefined;
	let max: number | undefined;
	for (const value of values) {
		if (min === undefined || value < min) min = value;
		if (max === undefined || value > max) max = value;
	}

	return [min, max];
}

function collectPlacedXs(series: readonly SummarySeries[], toNumber: XToNumber): number[] {
	const xs: number[] = [];
	for (const entry of series) {
		for (const point of entry.points) {
			if (isPlaced(point, toNumber)) xs.push(toNumber(point.x));
		}
	}

	return xs;
}

function collectWindowedYs(
	series: readonly SummarySeries[],
	toNumber: XToNumber,
	xWindow: XWindow
): number[] {
	const ys: number[] = [];
	for (const entry of series) {
		for (const point of entry.points) {
			if (point.y === null || !isPlaced(point, toNumber)) continue;
			if (isInsideWindow(toNumber(point.x), xWindow)) ys.push(point.y);
		}
	}

	return ys;
}
