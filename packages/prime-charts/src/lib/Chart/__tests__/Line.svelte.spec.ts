import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { MINUTE, START } from '../../../../test/time.ts';
import '../../../../test/tailwind.css';
import Line from '../Line.svelte';
import LineSeriesChart from './fixtures/LineSeriesChart.svelte';

const WIDTH = 400;
const HEIGHT = 200;

const TEN_THOUSAND = 10_000;
const TEN_THOUSAND_POINTS_BUDGET_MS = 250;
const BUDGET_RUNS = 3;

function buildDate(minute: number, y: number | null) {
	return { x: new Date(START + minute * MINUTE), y };
}

function buildRamp(count: number) {
	return Array.from({ length: count }, (_, i) => buildDate(i, (i * 7) % 13));
}

function buildToken(slot: number) {
	const probe = document.createElement('span');
	probe.style.color = `var(--color-chart-series-${slot})`;
	document.body.append(probe);
	const computed = getComputedStyle(probe).color;
	probe.remove();
	return computed;
}

function readStroke(element: Element | undefined) {
	return element ? getComputedStyle(element).stroke : undefined;
}

function buildNamedSeries(count: number, extra: Record<number, object> = {}) {
	return Array.from({ length: count }, (_, i) => ({
		name: `Series ${i}`,
		points: [buildDate(0, i), buildDate(1, i + 5), buildDate(2, i + 2)],
		...extra[i]
	}));
}

function queryPaths(container: Element) {
	return [...container.querySelectorAll('path')];
}

function buildReading(points: ReturnType<typeof buildDate>[]) {
	return [{ name: 'Reading', points }];
}

describe('Chart.Line', () => {
	it('draws one path across the measured width for a series', async () => {
		const points = [buildDate(0, 2), buildDate(1, 8), buildDate(2, 5)];

		const { container } = render(LineSeriesChart, {
			props: { series: buildReading(points), width: WIDTH, height: HEIGHT }
		});

		await expect
			.poll(() => queryPaths(container).map((path) => path.getAttribute('d')))
			.toEqual([`M0,${HEIGHT}L${WIDTH / 2},0L${WIDTH},${HEIGHT / 2}`]);
	});

	it('draws no path for an empty series', async () => {
		const { container } = render(LineSeriesChart, {
			props: { series: buildReading([]), width: WIDTH, height: HEIGHT }
		});

		await expect
			.poll(() => container.querySelector('svg')?.getAttribute('width'))
			.toBe(String(WIDTH));

		expect(queryPaths(container)).toHaveLength(0);
	});

	describe('hidden binding', () => {
		it('draws the line and writes the toggle back to a binding that starts undefined', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: buildReading([buildDate(0, 2), buildDate(1, 8)]),
					width: WIDTH,
					height: HEIGHT,
					isHiddenBound: true
				}
			});

			const frame = container.querySelector('[data-bound-hidden]')!;

			await expect.poll(() => queryPaths(container)).toHaveLength(1);
			expect(frame.getAttribute('data-bound-hidden')).toBe('undefined');

			container.querySelector('button')!.click();

			await expect.poll(() => frame.getAttribute('data-bound-hidden')).toBe('true');
			expect(queryPaths(container)).toHaveLength(0);
		});
	});

	describe('colors', () => {
		it('draws three series in the first three palette colors', async () => {
			const { container } = render(LineSeriesChart, {
				props: { series: buildNamedSeries(3), width: WIDTH, height: HEIGHT }
			});

			await expect.poll(() => queryPaths(container)).toHaveLength(3);

			const colors = queryPaths(container).map(readStroke);
			expect(
				new Set([buildToken(1), buildToken(2), buildToken(3)]).size,
				'the first three tokens differ'
			).toBe(3);

			expect(colors).toEqual([buildToken(1), buildToken(2), buildToken(3)]);
		});

		it('keeps the third color when the second is hidden', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: buildNamedSeries(3, { 1: { hidden: true } }),
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect.poll(() => queryPaths(container)).toHaveLength(2);

			expect(queryPaths(container).map(readStroke)).toEqual([buildToken(1), buildToken(3)]);
		});

		it('lets a color override win over the palette slot', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: buildNamedSeries(2, { 0: { color: '--color-chart-series-5' } }),
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect.poll(() => queryPaths(container)).toHaveLength(2);

			expect(queryPaths(container).map(readStroke)).toEqual([buildToken(5), buildToken(2)]);
		});

		it('wraps the eighth series to the first palette color', async () => {
			const { container } = render(LineSeriesChart, {
				props: { series: buildNamedSeries(8), width: WIDTH, height: HEIGHT }
			});

			await expect.poll(() => queryPaths(container)).toHaveLength(8);

			expect(readStroke(queryPaths(container)[7])).toBe(buildToken(1));
		});

		it('refuses a raw color', () => {
			// @ts-expect-error a raw color is not a CSS variable name
			const raw: ComponentProps<typeof Line>['color'] = '#ff0000';
			expect(raw).toBe('#ff0000');
		});
	});

	describe('gaps and dots', () => {
		it('splits the path into two subpaths at a gap', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: [
						{
							name: 'Gappy',
							points: [
								buildDate(0, 1),
								buildDate(1, 2),
								buildDate(2, null),
								buildDate(3, 4),
								buildDate(4, 3)
							]
						}
					],
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect.poll(() => queryPaths(container)).toHaveLength(1);

			const pathData = queryPaths(container)[0].getAttribute('d') ?? '';
			expect(pathData.match(/M/g)).toHaveLength(2);
		});

		it('draws a one-point series as a dot in the series color', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: [{ name: 'Lone', points: [buildDate(0, 3)] }],
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect.poll(() => container.querySelectorAll('circle')).toHaveLength(1);

			const dot = container.querySelector('circle');
			expect(getComputedStyle(dot as Element).fill).toBe(buildToken(1));
		});

		it('draws an isolated point between gaps as a dot beside the line', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: [
						{
							name: 'Isolated',
							points: [
								buildDate(0, 1),
								buildDate(1, 2),
								buildDate(2, null),
								buildDate(3, 5),
								buildDate(4, null)
							]
						}
					],
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect.poll(() => container.querySelectorAll('circle')).toHaveLength(1);

			expect(queryPaths(container)).toHaveLength(1);
			expect(queryPaths(container)[0].getAttribute('d')?.match(/M/g)).toHaveLength(1);
		});

		it('draws nothing for an all-gap series', async () => {
			const { container } = render(LineSeriesChart, {
				props: {
					series: [{ name: 'Empty', points: [buildDate(0, null), buildDate(1, null)] }],
					width: WIDTH,
					height: HEIGHT
				}
			});

			await expect
				.poll(() => container.querySelector('svg')?.getAttribute('width'))
				.toBe(String(WIDTH));

			expect(container.querySelectorAll('path, circle')).toHaveLength(0);
		});
	});

	describe('budget', () => {
		it('draws ten thousand points inside the budget', async () => {
			const series = buildReading(buildRamp(TEN_THOUSAND));
			const timings: number[] = [];

			for (let run = 0; run < BUDGET_RUNS; run++) {
				const started = performance.now();
				const { container, unmount } = render(LineSeriesChart, {
					props: { series, width: WIDTH, height: HEIGHT }
				});

				await expect.poll(() => queryPaths(container)[0]?.getAttribute('d')).toMatch(/L/);
				timings.push(performance.now() - started);
				unmount();
			}

			const slowest = Math.max(...timings);
			expect(
				slowest,
				`ms per run: ${timings.map((time) => time.toFixed(1)).join(', ')}`
			).toBeLessThan(TEN_THOUSAND_POINTS_BUDGET_MS);
		});
	});
});
