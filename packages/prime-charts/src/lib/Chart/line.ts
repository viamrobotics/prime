import { line } from 'd3-shape';
import type { ChartPoint, ChartXValue } from './point.ts';
import type { PlotPosition } from './usePlot.svelte.ts';
import type { XToNumber } from './x-scales.ts';

/** A lone point's dot radius, in pixels. */
export const DOT_RADIUS = 3;

interface PlacedPoint {
	x: number;
	y: number;
}

/** Runs of consecutive drawable points, so a gap ends one run and starts the next. */
export function splitPlacedRuns(
	points: readonly ChartPoint<ChartXValue>[],
	position: PlotPosition,
	toNumber: XToNumber
): PlacedPoint[][] {
	const runs: PlacedPoint[][] = [];
	let current: PlacedPoint[] = [];
	for (const point of points) {
		const x = position.x(toNumber(point.x));
		const y = point.y === null ? Number.NaN : position.y(point.y);
		if (Number.isFinite(x) && Number.isFinite(y)) {
			current.push({ x, y });
			continue;
		}

		if (current.length > 0) runs.push(current);
		current = [];
	}

	if (current.length > 0) runs.push(current);

	return runs;
}

/** One path through every run of two or more points. A lone point draws as a dot instead. */
export function buildLinePath(runs: readonly PlacedPoint[][]): string {
	const draw = line<PlacedPoint>()
		.x((point) => point.x)
		.y((point) => point.y);

	return runs
		.filter((run) => run.length > 1)
		.map((run) => draw(run))
		.join('');
}

/** The point of every run of one, which no line reaches, so it draws as a dot. */
export function findLoneDots(runs: readonly PlacedPoint[][]): PlacedPoint[] {
	return runs.filter((run) => run.length === 1).map((run) => run[0]);
}
