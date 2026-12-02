import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { SETTLE_FRAMES, settleFrames } from '../../../../test/frames.ts';
import { queryHtmlLayer, readLayerPadding, measurePlotBox } from '../../../../test/parts.ts';
import '../../../../test/tailwind.css';
import type { ChartPoint } from '../point.ts';
import AxesChart from './fixtures/AxesChart.svelte';

const SUBPIXEL = 0.1;
const LONG_LABEL = 'Friday, November 20, 2026 at 10:30:00 AM';
const ONE_MINUTE_MS = 60_000;
const CHART_WIDTH = 470;
const BAND_NARROWEST_WIDTH = 415;
const NO_GUTTER_WIDTH = 400;
const SINGLE_TICK_WIDTH = 220;
const WIDE_LABELS_WIDTH = 230;
const TICK_DROP_WIDTH = 430;
const OVERHANG_SHARE = 0.5;
const LABEL_TO_PLOT_RATIO = 1.1;
const WIDE_Y_LABEL_SCALE = 1000;
const ONE_MINUTE_TICKS = 10;
const FIVE_MINUTE_TICKS = 2;
const FIXED_COLUMN = { className: 'w-24', width: 96 };
const FRACTIONAL_COLUMN = { className: 'min-w-[60.3px]', width: 60.3 };

const errors: string[] = [];

const shortOfAMinute = [
	{ x: buildMinutesPastTen(0, 0), y: 2 },
	{ x: buildMinutesPastTen(9, 1), y: 8 }
];

const wholeMinutes = [
	{ x: buildMinutesPastTen(0, 0), y: 5 },
	{ x: buildMinutesPastTen(10, 0), y: 1000 }
];

function buildReading(points: ChartPoint[]) {
	return [{ name: 'Reading', points }];
}

function recordError(event: ErrorEvent) {
	errors.push(String(event.message || event.error));
}

function measureFrame(container: Element) {
	return container.querySelector<HTMLElement>('[data-testid="frame"]')!;
}

function measurePathBox(container: Element) {
	return container.querySelector('path')!.getBoundingClientRect();
}

function measureXLabelBoxes(container: Element) {
	return [...container.querySelectorAll('.x-part span')].map((node) =>
		node.getBoundingClientRect()
	);
}

function measureYLabelBoxes(container: Element) {
	return [...container.querySelectorAll('.y-part span')].map((node) =>
		node.getBoundingClientRect()
	);
}

function computeCenter(box: DOMRect) {
	return box.left + box.width / 2;
}

function recordPaddingChanges(container: Element) {
	const changes: string[] = [];
	let last = readLayerPadding(container);
	const observer = new MutationObserver(() => {
		const current = readLayerPadding(container);
		if (current === last) return;
		changes.push(current);
		last = current;
	});

	observer.observe(queryHtmlLayer(container), { attributes: true, attributeFilter: ['style'] });
	return { changes, stop: () => observer.disconnect() };
}

async function waitUntilSettled(container: Element) {
	await expect.poll(() => container.querySelectorAll('.x-part span').length).toBeGreaterThan(0);
	await expect.poll(() => container.querySelector('path')).not.toBeNull();
	await settleFrames(SETTLE_FRAMES);
}

function buildMinutesPastTen(minutes: number, seconds: number) {
	return new Date(2026, 0, 1, 10, minutes, seconds);
}

async function measureLabelPlaces(dir: 'ltr' | 'rtl') {
	const { container, unmount } = render(AxesChart, {
		props: { series: buildReading(wholeMinutes), width: CHART_WIDTH, dir }
	});

	await waitUntilSettled(container);
	const plotLeft = measurePlotBox(container).left;
	const places = {
		x: measureXLabelBoxes(container).map((box) => computeCenter(box) - plotLeft),
		y: measureYLabelBoxes(container).map((box) => box.right - plotLeft)
	};

	unmount();
	return places;
}

function computeOffsets(expected: number[], actual: number[]) {
	return actual
		.map((place, index) => ({ index, offset: Math.abs(place - expected[index]) }))
		.filter(({ offset }) => offset > SUBPIXEL);
}

beforeEach(() => {
	errors.length = 0;
	window.addEventListener('error', recordError);
});

afterEach(() => {
	window.removeEventListener('error', recordError);
});

describe('Chart axes settling', () => {
	it('settles every width across a band where the last tick falls short of the domain end', async () => {
		const points = [
			{ x: buildMinutesPastTen(0, 0), y: 2 },
			{ x: buildMinutesPastTen(9, 1), y: 8 }
		];

		const { container } = render(AxesChart, {
			props: { series: buildReading(points), width: CHART_WIDTH }
		});

		await expect.poll(() => container.querySelectorAll('.x-part span').length).toBeGreaterThan(1);
		await settleFrames(SETTLE_FRAMES);

		const unsettled: number[] = [];
		const overhanging: number[] = [];
		for (let width = CHART_WIDTH; width >= BAND_NARROWEST_WIDTH; width--) {
			const recorder = recordPaddingChanges(container);
			measureFrame(container).style.width = `${width}px`;
			await settleFrames(SETTLE_FRAMES);
			recorder.stop();
			if (recorder.changes.length > 1) unsettled.push(width);
			if (
				measureXLabelBoxes(container).at(-1)!.right >
				measurePlotBox(container).right + SUBPIXEL
			) {
				overhanging.push(width);
			}
		}

		expect(unsettled).toEqual([]);
		expect(overhanging).toEqual([]);
		expect(errors).toEqual([]);
	});

	it('changes the padding at most once when a slide replaces the last x label', async () => {
		const { container, rerender } = render(AxesChart, {
			props: { series: buildReading(shortOfAMinute), width: CHART_WIDTH }
		});

		await waitUntilSettled(container);
		const recorder = recordPaddingChanges(container);

		await rerender({
			series: buildReading(
				shortOfAMinute.map((point) => ({
					...point,
					x: new Date(point.x.getTime() + ONE_MINUTE_MS)
				}))
			)
		});

		await settleFrames(SETTLE_FRAMES);
		recorder.stop();

		expect(
			container.querySelector('.x-part span:last-child')?.textContent?.trim(),
			'the slide brings a new last label'
		).toBe('10:10');

		expect(
			recorder.changes.length,
			`padding changes: ${recorder.changes.join(' | ')}`
		).toBeLessThanOrEqual(1);
	});

	it('puts an overhanging last x label flush with the plot edge rather than past or short of it', async () => {
		const { container } = render(AxesChart, {
			props: { series: buildReading(shortOfAMinute), width: CHART_WIDTH }
		});

		await waitUntilSettled(container);

		const last = measureXLabelBoxes(container).at(-1)!;

		expect(measurePlotBox(container).right - last.right).toBeCloseTo(0, 1);
	});

	it('reserves no x gutter when the edge labels fit inside the drawing', async () => {
		const points = [
			{ x: buildMinutesPastTen(0, 7), y: 2 },
			{ x: buildMinutesPastTen(1, 7), y: 8 }
		];

		const { container } = render(AxesChart, {
			props: { series: buildReading(points), width: NO_GUTTER_WIDTH, hasYAxis: false }
		});

		await waitUntilSettled(container);

		expect(measurePathBox(container).width).toBe(NO_GUTTER_WIDTH);
	});

	it('keeps a single tick label inside the plot when it overhangs the nearer edge', async () => {
		const points = [
			{ x: buildMinutesPastTen(0, 30), y: 2 },
			{ x: buildMinutesPastTen(50, 30), y: 8 }
		];

		const { container } = render(AxesChart, {
			props: {
				series: buildReading(points),
				width: CHART_WIDTH,
				hasYAxis: false,
				formatX: () => 'Thursday, January 1, 10:30 AM'
			}
		});

		await waitUntilSettled(container);
		const labelWidth = measureXLabelBoxes(container)[0].width;

		measureFrame(container).style.width = `${Math.ceil(labelWidth * LABEL_TO_PLOT_RATIO)}px`;
		await settleFrames(SETTLE_FRAMES);

		const [label] = measureXLabelBoxes(container);
		const plot = measurePlotBox(container);
		expect(measureXLabelBoxes(container)).toHaveLength(1);
		expect(label.left).toBeGreaterThanOrEqual(plot.left - SUBPIXEL);
		expect(label.right).toBeLessThanOrEqual(plot.right + SUBPIXEL);
	});

	it('keeps the drawing inside the plot when a single tick label is wider than the plot', async () => {
		const points = [
			{ x: buildMinutesPastTen(5, 0), y: 2 },
			{ x: buildMinutesPastTen(55, 0), y: 8 }
		];

		const { container } = render(AxesChart, {
			props: { series: buildReading(points), width: SINGLE_TICK_WIDTH, formatX: () => LONG_LABEL }
		});

		await waitUntilSettled(container);

		const plot = measurePlotBox(container);
		const path = measurePathBox(container);
		expect(errors).toEqual([]);
		expect(path.width).toBeGreaterThan(0);
		expect(path.left).toBeGreaterThanOrEqual(plot.left);
		expect(path.right).toBeLessThanOrEqual(plot.right);
	});

	it('keeps half the plot for the drawing when both edge labels are wider than the plot', async () => {
		const points = [
			{ x: new Date('2026-01-01T00:00:00Z'), y: 2 },
			{ x: new Date('2026-01-01T06:00:00Z'), y: 8 }
		];

		const { container } = render(AxesChart, {
			props: {
				series: buildReading(points),
				width: WIDE_LABELS_WIDTH,
				hasYAxis: false,
				formatX: () => LONG_LABEL
			}
		});

		await waitUntilSettled(container);

		expect(measurePathBox(container).width).toBeCloseTo(
			WIDE_LABELS_WIDTH * (1 - OVERHANG_SHARE),
			1
		);
	});

	it('restores the gutters when data returns after the chart was empty', async () => {
		const { container, rerender } = render(AxesChart, {
			props: { series: buildReading(shortOfAMinute), width: CHART_WIDTH }
		});

		await waitUntilSettled(container);
		const before = measurePathBox(container);

		await rerender({ series: buildReading([]) });
		await expect.poll(() => container.querySelector('[data-part="empty"]')).not.toBeNull();
		await rerender({ series: buildReading(shortOfAMinute) });
		await waitUntilSettled(container);

		const after = measurePathBox(container);
		expect({ left: after.left, right: after.right }).toEqual({
			left: before.left,
			right: before.right
		});
	});
});

describe('Chart axes measuring', () => {
	it('raises no ResizeObserver loop error when a data update widens the y labels', async () => {
		const { container, rerender } = render(AxesChart, {
			props: { series: buildReading(wholeMinutes), width: CHART_WIDTH }
		});

		await waitUntilSettled(container);
		const narrowLeft = measurePathBox(container).left;

		await rerender({
			series: buildReading(
				wholeMinutes.map((point) => ({ ...point, y: point.y * WIDE_Y_LABEL_SCALE }))
			)
		});

		await settleFrames(SETTLE_FRAMES);

		expect(measurePathBox(container).left).toBeGreaterThan(narrowLeft);
		expect(errors.filter((message) => message.includes('ResizeObserver loop'))).toEqual([]);
	});

	it('raises no ResizeObserver loop error when widening the y labels narrows the x label row', async () => {
		const points = [
			{ x: buildMinutesPastTen(0, 0), y: 2 },
			{ x: buildMinutesPastTen(9, 0), y: 8 }
		];

		function formatX(value: Date) {
			return 'm'.repeat(value.getMinutes() + 1);
		}

		const { container, rerender } = render(AxesChart, {
			props: { series: buildReading(points), width: TICK_DROP_WIDTH, formatX }
		});

		await waitUntilSettled(container);
		const narrowTicks = measureXLabelBoxes(container).length;

		await rerender({
			series: buildReading(points.map((point) => ({ ...point, y: point.y * WIDE_Y_LABEL_SCALE }))),
			formatX
		});

		await settleFrames(SETTLE_FRAMES);

		expect({ before: narrowTicks, after: measureXLabelBoxes(container).length }).toEqual({
			before: ONE_MINUTE_TICKS,
			after: FIVE_MINUTE_TICKS
		});

		expect(errors.filter((message) => message.includes('ResizeObserver loop'))).toEqual([]);
	});

	it('places the x labels where a left-to-right chart does under a right-to-left ancestor', async () => {
		const leftToRight = await measureLabelPlaces('ltr');

		const rightToLeft = await measureLabelPlaces('rtl');

		expect(rightToLeft.x).toHaveLength(leftToRight.x.length);
		expect(computeOffsets(leftToRight.x, rightToLeft.x)).toEqual([]);
	});

	it('places the y labels where a left-to-right chart does under a right-to-left ancestor', async () => {
		const leftToRight = await measureLabelPlaces('ltr');

		const rightToLeft = await measureLabelPlaces('rtl');

		expect(rightToLeft.y).toHaveLength(leftToRight.y.length);
		expect(computeOffsets(leftToRight.y, rightToLeft.y)).toEqual([]);
	});

	it('takes a fixed width on the y axis class as the label column width', async () => {
		const { container } = render(AxesChart, {
			props: {
				series: buildReading(wholeMinutes),
				width: CHART_WIDTH,
				yClass: FIXED_COLUMN.className
			}
		});

		await waitUntilSettled(container);

		expect(container.querySelector('.y-part')!.getBoundingClientRect().width).toBe(
			FIXED_COLUMN.width
		);
	});

	it('keeps a y label column of fractional width inside the plot', async () => {
		const { container } = render(AxesChart, {
			props: {
				series: buildReading(wholeMinutes),
				width: CHART_WIDTH,
				yClass: FRACTIONAL_COLUMN.className
			}
		});

		await waitUntilSettled(container);

		const column = container.querySelector('.y-part')!.getBoundingClientRect();
		expect(column.width).toBeCloseTo(FRACTIONAL_COLUMN.width, 1);
		expect(column.left).toBeGreaterThanOrEqual(measurePlotBox(container).left);
	});
});
