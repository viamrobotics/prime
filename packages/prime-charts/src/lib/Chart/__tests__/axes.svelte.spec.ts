import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { waitUntilStable } from '../../../../test/frames.ts';
import { queryLabelNodes, readLayerPadding, measurePlotBox } from '../../../../test/parts.ts';
import { formatUtc } from '../../../../test/time.ts';
import '../../../../test/tailwind.css';
import AxesChart from './fixtures/AxesChart.svelte';
import StackedAxesChart from './fixtures/StackedAxesChart.svelte';

const points = [
	{ x: new Date('2026-01-01T00:00:00Z'), y: 2 },
	{ x: new Date('2026-01-01T00:01:00Z'), y: 8 }
];

const series = [{ name: 'Reading', points }];

const WIDE_LABEL = '1,234,567.89 units';
const TICK_SIZE = 6;
const LABEL_GAP = 10;
const SIZE_16_PX = 64;
const SIZE_32_PX = 128;
const SUBPIXEL = 0.5;
function readLabels(container: Element, part: string) {
	return queryLabelNodes(container, part).map((node) => node.textContent?.trim());
}

function measureLabelBoxes(container: Element, part: string) {
	return queryLabelNodes(container, part).map((node) => node.getBoundingClientRect());
}

function measureOffset(container: Element) {
	return (
		container.querySelector('path')!.getBoundingClientRect().left - measurePlotBox(container).left
	);
}

async function waitUntilSettled(container: Element) {
	await expect.poll(() => readLabels(container, 'x-part').length).toBeGreaterThan(1);
	await expect.poll(() => container.querySelector('path')).not.toBeNull();
	await waitUntilStable(() => readLayerPadding(container));
}

function queryAxisMarks(container: Element) {
	return [...container.querySelectorAll('svg line.stroke-chart-axis')].map((line) =>
		line.getBoundingClientRect()
	);
}

function isNear(actual: number, expected: number) {
	return Math.abs(actual - expected) <= SUBPIXEL;
}

function queryXTickMarks(container: Element) {
	return queryAxisMarks(container).filter(
		(box) => box.width <= SUBPIXEL && isNear(box.height, TICK_SIZE)
	);
}

function queryYTickMarks(container: Element) {
	return queryAxisMarks(container).filter(
		(box) => box.height <= SUBPIXEL && isNear(box.width, TICK_SIZE)
	);
}

function queryXAxisLine(container: Element) {
	return queryAxisMarks(container).find(
		(box) => box.height <= SUBPIXEL && box.width > TICK_SIZE + SUBPIXEL
	)!;
}

function queryYAxisLine(container: Element) {
	return queryAxisMarks(container).find(
		(box) => box.width <= SUBPIXEL && box.height > TICK_SIZE + SUBPIXEL
	)!;
}

function measureBottomGutter(container: Element) {
	return measurePlotBox(container).bottom - queryXAxisLine(container).top;
}

function queryLabelRow(container: Element) {
	return container.querySelector('.x-part')!;
}

function measureColumnGutter(container: Element) {
	return Math.ceil(container.querySelector('.y-part')!.getBoundingClientRect().width) + LABEL_GAP;
}

function measureRowGutter(container: Element) {
	return Math.ceil(queryLabelRow(container).getBoundingClientRect().height) + TICK_SIZE;
}

function findOutsidePlot(container: Element, part: string) {
	const plot = measurePlotBox(container);
	return measureLabelBoxes(container, part)
		.map((box, index) => ({ index, text: readLabels(container, part)[index], box }))
		.filter(
			({ box }) =>
				box.left < plot.left - SUBPIXEL ||
				box.right > plot.right + SUBPIXEL ||
				box.top < plot.top - SUBPIXEL ||
				box.bottom > plot.bottom + SUBPIXEL
		)
		.map(({ index, text }) => `${part} label ${index} "${text}"`);
}

function filterOutMatches(texts: (string | undefined)[], isMatch: (text: string) => boolean) {
	return texts.filter((text) => !isMatch(text ?? ''));
}

describe('Chart axes', () => {
	it('labels every x tick with the given format', async () => {
		const { container } = render(AxesChart, { props: { series, formatX: () => 'tick-x' } });
		await expect.poll(() => readLabels(container, 'x-part').length).toBeGreaterThan(1);

		const unformatted = filterOutMatches(
			readLabels(container, 'x-part'),
			(text) => text === 'tick-x'
		);

		expect(unformatted).toEqual([]);
	});

	it('labels every y tick with the given format', async () => {
		const { container } = render(AxesChart, {
			props: { series, formatY: (value: number) => `${value} units` }
		});

		await expect.poll(() => readLabels(container, 'y-part').length).toBeGreaterThan(1);

		const unformatted = filterOutMatches(readLabels(container, 'y-part'), (text) =>
			text.endsWith(' units')
		);

		expect(unformatted).toEqual([]);
	});

	it('labels the x ticks from the time scale by default', async () => {
		const { container } = render(AxesChart, { props: { series } });
		await expect.poll(() => readLabels(container, 'x-part').length).toBeGreaterThan(1);

		const unexpected = filterOutMatches(readLabels(container, 'x-part'), (text) =>
			/^[\d:.A-Za-z ]+$/.test(text)
		);

		expect(unexpected).toEqual([]);
		expect(
			readLabels(container, 'x-part').some((text) => text?.startsWith(':')),
			`a seconds label such as ":15" among ${readLabels(container, 'x-part').join(' ')}`
		).toBe(true);
	});

	it('starts the line at the plot edge without axes', async () => {
		const { container } = render(AxesChart, { props: { series, hasAxes: false } });
		await expect.poll(() => container.querySelector('path')).not.toBeNull();

		expect(measureOffset(container)).toBe(0);
	});

	it('starts the line exactly one measured y label column and gap from the plot edge', async () => {
		const { container } = render(AxesChart, { props: { series, formatY: () => WIDE_LABEL } });
		await waitUntilSettled(container);

		expect(measureOffset(container)).toBe(measureColumnGutter(container));
	});

	it('counts a border on the y axis class exactly once in the left gutter', async () => {
		const { container } = render(AxesChart, { props: { series, yClass: 'border-l-8' } });
		await waitUntilSettled(container);

		expect(measureOffset(container)).toBe(measureColumnGutter(container));
		expect(
			container.querySelector('.y-part')!.getBoundingClientRect().width,
			'column includes its 8px border'
		).toBeGreaterThanOrEqual(8);
	});

	it('draws one grid line per y tick', async () => {
		const { container } = render(AxesChart, { props: { series, yMin: 0, yMax: 10 } });
		await expect.poll(() => readLabels(container, 'y-part').length).toBeGreaterThan(1);
		const ticks = readLabels(container, 'y-part').length;
		expect(container.querySelectorAll('.grid-part line')).toHaveLength(ticks);
	});

	it('keeps the y ticks of the hidden data with every series hidden', async () => {
		const { container } = render(AxesChart, {
			props: { series: [{ name: 'Reading', points, hidden: true }] }
		});

		await expect
			.poll(() => readLabels(container, 'y-part'))
			.toEqual(['2', '3', '4', '5', '6', '7', '8']);
	});

	it('keeps a wide y label inside the plot', async () => {
		const { container } = render(AxesChart, { props: { series, formatY: () => WIDE_LABEL } });
		await waitUntilSettled(container);

		expect(findOutsidePlot(container, 'y-part')).toEqual([]);
	});

	it('keeps every x label inside the plot box vertically', async () => {
		const { container } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		expect(findOutsidePlot(container, 'x-part')).toEqual([]);
	});

	it('takes the measured x row height and the tick length as the bottom gutter', async () => {
		const { container } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		expect(measureBottomGutter(container)).toBeCloseTo(measureRowGutter(container), 1);
	});

	it('sizes the bottom gutter from a minimum height on the x axis class', async () => {
		const { container } = render(AxesChart, {
			props: { series, formatX: formatUtc, xClass: 'min-h-16' }
		});

		await waitUntilSettled(container);

		const row = queryLabelRow(container).getBoundingClientRect();
		expect(row.height, 'label row takes min-h-16').toBe(SIZE_16_PX);
		expect(measureBottomGutter(container)).toBeCloseTo(SIZE_16_PX + TICK_SIZE, 1);
	});

	it('centers each x label on its tick mark', async () => {
		const { container } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		const boxes = measureLabelBoxes(container, 'x-part');
		const marks = queryXTickMarks(container);
		expect(marks).toHaveLength(boxes.length);
		const misplaced = boxes
			.map((box, index) => ({
				text: readLabels(container, 'x-part')[index],
				distance: Math.abs(box.left + box.width / 2 - marks[index].left)
			}))
			.filter(({ distance }) => distance > SUBPIXEL);

		expect(misplaced).toEqual([]);
	});

	it.each([
		{ frame: 'no class', yClass: undefined },
		{ frame: 'top padding and border', yClass: 'pt-4 border-t-8 pb-1' }
	])('centers each y label on its tick mark under $frame', async ({ yClass }) => {
		const { container } = render(AxesChart, { props: { series, yMin: 0, yMax: 10, yClass } });
		await waitUntilSettled(container);
		await expect.poll(() => readLabels(container, 'y-part').length).toBeGreaterThan(1);

		const boxes = measureLabelBoxes(container, 'y-part');
		const marks = queryYTickMarks(container);
		expect(marks).toHaveLength(boxes.length);
		const misplaced = boxes
			.map((box, index) => ({
				text: readLabels(container, 'y-part')[index],
				distance: Math.abs(box.top + box.height / 2 - marks[index].top)
			}))
			.filter(({ distance }) => distance > SUBPIXEL);

		expect(misplaced).toEqual([]);
	});

	it('draws the y tick marks at their values, from the lowest at the bottom up', async () => {
		const { container } = render(AxesChart, { props: { series, yMin: 0, yMax: 10 } });
		await waitUntilSettled(container);
		await expect.poll(() => readLabels(container, 'y-part')).toContain('10');

		const values = readLabels(container, 'y-part').map(Number);
		const tops = queryYTickMarks(container).map((box) => box.top);
		const axis = queryYAxisLine(container);
		const span = values.at(-1)! - values[0];
		const misplaced = values
			.map((value, index) => ({
				value,
				expected: axis.bottom - ((value - values[0]) / span) * axis.height,
				actual: tops[index]
			}))
			.filter(({ expected, actual }) => !isNear(actual, expected));

		expect(misplaced).toEqual([]);
	});

	it('starts the x tick marks on the axis line and keeps them along its length', async () => {
		const { container } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		const axis = queryXAxisLine(container);
		expect(queryXTickMarks(container), 'x tick marks drawn').toHaveLength(
			readLabels(container, 'x-part').length
		);

		const stray = queryXTickMarks(container)
			.map((box, index) => ({ index, box }))
			.filter(
				({ box }) =>
					!isNear(box.top, axis.top) ||
					box.left < axis.left - SUBPIXEL ||
					box.left > axis.right + SUBPIXEL
			)
			.map(({ index }) => `x tick mark ${index}`);

		expect(stray).toEqual([]);
	});

	it('draws the y tick marks left of the axis line, ending on it', async () => {
		const { container } = render(AxesChart, { props: { series } });
		await waitUntilSettled(container);

		const axis = queryYAxisLine(container);
		const stray = queryYTickMarks(container)
			.map((box, index) => ({ index, box }))
			.filter(({ box }) => !isNear(box.right, axis.left))
			.map(({ index }) => `y tick mark ${index}`);

		expect(queryYTickMarks(container).length).toBeGreaterThan(1);
		expect(stray).toEqual([]);
	});

	it('aligns stacked plots whose y axes share a minimum width class', async () => {
		const { container } = render(StackedAxesChart, { props: { points, yClass: 'min-w-16' } });
		const charts = ['narrow', 'wide'].map(
			(name) => container.querySelector(`[data-testid="${name}"]`)!
		);

		await expect
			.poll(() => charts.map((chart) => measureOffset(chart)))
			.toEqual([SIZE_16_PX + LABEL_GAP, SIZE_16_PX + LABEL_GAP]);
	});

	it('leaves stacked plots misaligned by their own labels without a shared y axis class', async () => {
		const { container } = render(StackedAxesChart, { props: { points, yClass: undefined } });
		const [narrow, wide] = ['narrow', 'wide'].map(
			(name) => container.querySelector(`[data-testid="${name}"]`)!
		);

		await expect.poll(() => measureOffset(wide)).toBe(measureColumnGutter(wide));
		await expect.poll(() => measureOffset(narrow)).toBe(measureColumnGutter(narrow));
		expect(measureOffset(narrow)).toBeLessThan(measureOffset(wide));
	});

	it.each([{ hasYAxis: true }, { hasYAxis: false }])(
		'keeps the first and last x labels inside the plot with a y axis: $hasYAxis',
		async ({ hasYAxis }) => {
			const { container } = render(AxesChart, {
				props: { series, hasYAxis, formatX: formatUtc }
			});

			await waitUntilSettled(container);

			expect(findOutsidePlot(container, 'x-part')).toEqual([]);
		}
	);
});

describe('Chart axes after mounting', () => {
	it('widens the left gutter when the y format changes to a wider label', async () => {
		const { container, rerender } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);
		const before = measureOffset(container);

		await rerender({ formatY: () => WIDE_LABEL });

		await expect.poll(() => measureOffset(container)).toBeGreaterThan(before);
		await waitUntilSettled(container);
		expect(measureOffset(container)).toBe(measureColumnGutter(container));
		expect(findOutsidePlot(container, 'y-part')).toEqual([]);
	});

	it('takes a new y axis class as the left gutter', async () => {
		const { container, rerender } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		await rerender({ yClass: 'min-w-32' });

		await expect.poll(() => measureOffset(container)).toBe(SIZE_32_PX + LABEL_GAP);
		expect(findOutsidePlot(container, 'y-part')).toEqual([]);
	});

	it('takes a new x axis class as the bottom gutter', async () => {
		const { container, rerender } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		await rerender({ xClass: 'min-h-16' });

		await expect.poll(() => measureBottomGutter(container)).toBeCloseTo(SIZE_16_PX + TICK_SIZE, 1);
		expect(findOutsidePlot(container, 'x-part')).toEqual([]);
	});

	it('keeps the x labels inside the plot when the x format changes to a wider label', async () => {
		const { container, rerender } = render(AxesChart, { props: { series, formatX: formatUtc } });
		await waitUntilSettled(container);

		await rerender({ formatX: () => WIDE_LABEL });

		await expect.poll(() => readLabels(container, 'x-part')[0]).toBe(WIDE_LABEL);
		await waitUntilSettled(container);
		expect(findOutsidePlot(container, 'x-part')).toEqual([]);
	});
});
