import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { waitUntilStable } from '../../../../test/frames.ts';
import {
	queryLabelNodes,
	queryPlot,
	measurePlotBox,
	queryReadout,
	readReadoutLines
} from '../../../../test/parts.ts';
import { MINUTE, START } from '../../../../test/time.ts';
import '../../../../test/tailwind.css';
import TooltipChart from './fixtures/TooltipChart.svelte';

const NEAR_TOP = 0.05;
const NEAR_BOTTOM = 0.95;
const MIDDLE = 0.5;
const NEAR_LEFT = 0.01;
const NEAR_RIGHT = 0.99;
const HIDDEN_LINE_HEIGHT = 0.125;

const POINT_COUNT = 3;

const low = { name: 'cell-01', points: flattenText(10) };
const high = { name: 'cell-02', points: flattenText(90) };

function flattenText(value: number) {
	return Array.from({ length: POINT_COUNT }, (_, minute) => ({
		x: new Date(START + minute * MINUTE),
		y: value
	}));
}

function measureLabelCenters(container: Element, part: string) {
	return queryLabelNodes(container, part)
		.map((node) => node.getBoundingClientRect())
		.map((box) => `${box.left + box.width / 2},${box.top + box.height / 2}`)
		.join(' ');
}

async function waitForSettledLabels(container: Element, part: string) {
	await expect.poll(() => queryLabelNodes(container, part).length).toBeGreaterThan(1);
	await expect.poll(() => container.querySelector('path')).not.toBeNull();
	await waitUntilStable(() => measureLabelCenters(container, part));
}

async function hoverOnLabel(container: Element, part: string, which: 'first' | 'last') {
	await waitForSettledLabels(container, part);
	const nodes = queryLabelNodes(container, part);
	const label = (which === 'first' ? nodes[0] : nodes.at(-1))!.getBoundingClientRect();
	const box = measurePlotBox(container);
	await userEvent.hover(queryPlot(container), {
		position: {
			x: label.left + label.width / 2 - box.left,
			y: label.top + label.height / 2 - box.top
		}
	});
}

async function hoverAt(container: Element, xFraction: number, yFraction: number) {
	await expect.poll(() => container.querySelector('path')).not.toBeNull();
	const { width, height } = measurePlotBox(container);
	await userEvent.hover(queryPlot(container), {
		position: { x: width * xFraction, y: height * yFraction }
	});
}

describe('Chart.Tooltip', () => {
	it.each([
		{ yFraction: NEAR_TOP, name: 'cell-02', value: '90' },
		{ yFraction: NEAR_BOTTOM, name: 'cell-01', value: '10' }
	])('shows $name, the series nearest the pointer', async ({ yFraction, name, value }) => {
		const { container } = render(TooltipChart, {
			props: { series: [low, high], formatX: () => 'time' }
		});

		await hoverAt(container, MIDDLE, yFraction);

		await expect.poll(() => readReadoutLines(container)).toEqual([name, 'time', value]);
	});

	it('paints the swatch in the series color', async () => {
		const { container } = render(TooltipChart, { props: { series: [low, high] } });

		await hoverAt(container, MIDDLE, NEAR_TOP);

		await expect.poll(() => queryReadout(container)).not.toBeNull();
		const swatch = queryReadout(container)!.querySelector<HTMLElement>(
			'[data-part="tooltip-swatch"]'
		);

		expect(swatch?.style.backgroundColor).toBe('var(--color-chart-series-2)');
	});

	it('ignores a hidden series', async () => {
		const hidden = { name: 'cell-03', points: flattenText(80), hidden: true };
		const { container } = render(TooltipChart, { props: { series: [low, high, hidden] } });

		await hoverAt(container, MIDDLE, HIDDEN_LINE_HEIGHT);

		await expect.poll(() => readReadoutLines(container)[0]).toBe('cell-02');
	});

	it('hides the readout when the pointer leaves', async () => {
		const { container } = render(TooltipChart, { props: { series: [low, high] } });
		await hoverAt(container, MIDDLE, NEAR_TOP);
		await expect.poll(() => queryReadout(container)).not.toBeNull();

		await userEvent.unhover(queryPlot(container));

		await expect.poll(() => queryReadout(container)).toBeNull();
	});

	it('hides a hovered readout on Escape with the pointer still on the plot', async () => {
		const { container } = render(TooltipChart, { props: { series: [low, high] } });
		await hoverAt(container, MIDDLE, NEAR_TOP);
		await expect.poll(() => queryReadout(container)).not.toBeNull();

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => queryReadout(container)).toBeNull();
	});

	it('hides the readout from assistive technology', async () => {
		const { container } = render(TooltipChart, { props: { series: [low, high] } });

		await hoverAt(container, MIDDLE, NEAR_TOP);

		await expect.poll(() => queryReadout(container)?.getAttribute('aria-hidden')).toBe('true');
	});

	it('keeps the readout inside the plot at its top right corner', async () => {
		const { container } = render(TooltipChart, { props: { series: [low, high] } });

		await hoverAt(container, NEAR_RIGHT, NEAR_TOP);

		await expect.poll(() => queryReadout(container)).not.toBeNull();
		const plotBox = measurePlotBox(container);
		const readoutBox = queryReadout(container)!.getBoundingClientRect();
		expect(readoutBox.right, 'readout right edge against the plot').toBeLessThanOrEqual(
			plotBox.right
		);

		expect(readoutBox.top, 'readout top edge against the plot').toBeGreaterThanOrEqual(plotBox.top);
	});

	it('formats with its own formatX and formatY', async () => {
		const { container } = render(TooltipChart, {
			props: {
				series: [low, high],
				hasAxes: true,
				formatAxisX: () => 'axis-x',
				formatAxisY: (value: number) => `${value} axis`,
				formatX: () => 'tooltip-x',
				formatY: (value: number) => `${value} tooltip`
			}
		});

		await hoverAt(container, MIDDLE, NEAR_TOP);

		await expect
			.poll(() => readReadoutLines(container))
			.toEqual(['cell-02', 'tooltip-x', '90 tooltip']);
	});

	it('falls back to the axis formats', async () => {
		const { container } = render(TooltipChart, {
			props: {
				series: [low, high],
				hasAxes: true,
				formatAxisX: () => 'axis-x',
				formatAxisY: (value: number) => `${value} axis`
			}
		});

		await hoverAt(container, MIDDLE, NEAR_TOP);

		await expect.poll(() => readReadoutLines(container)).toEqual(['cell-02', 'axis-x', '90 axis']);
	});

	it.each([
		{ part: 'y-part', which: 'last', name: 'cell-02', value: '90 axis' },
		{ part: 'x-part', which: 'first', name: 'cell-01', value: '10 axis' }
	] as const)(
		'answers a pointer resting on a tick label of the $part axis',
		async ({ part, which, name, value }) => {
			const { container } = render(TooltipChart, {
				props: {
					series: [low, high],
					hasAxes: true,
					formatAxisX: () => 'axis-x',
					formatAxisY: (tick: number) => `${tick} axis`
				}
			});

			await hoverOnLabel(container, part, which);

			await expect.poll(() => readReadoutLines(container)).toEqual([name, 'axis-x', value]);
		}
	);

	it('formats the time as a full date and time with seconds and the value grouped by default', async () => {
		const points = [
			{ x: new Date(2026, 5, 15, 12, 0, 7), y: 12345.6 },
			{ x: new Date(2026, 5, 15, 12, 1, 7), y: 12345.6 }
		];

		const { container } = render(TooltipChart, {
			props: { series: [{ name: 'cell-01', points }] }
		});

		await hoverAt(container, NEAR_LEFT, MIDDLE);

		await expect
			.poll(() => readReadoutLines(container).map((line) => line?.replace(/\s/g, ' ')))
			.toEqual(['cell-01', 'Jun 15, 2026, 12:00:07 PM', '12,345.6']);
	});

	it.each([
		{ yFraction: NEAR_TOP, name: 'cell-01', value: '12.3 °' },
		{ yFraction: NEAR_BOTTOM, name: 'cell-02', value: '4 V' }
	])('follows the $name value with its own unit', async ({ yFraction, name, value }) => {
		const series = [
			{ name: 'cell-01', unit: '°', points: flattenText(12.3) },
			{ name: 'cell-02', unit: 'V', points: flattenText(4) }
		];

		const { container } = render(TooltipChart, { props: { series, formatX: () => 'time' } });

		await hoverAt(container, MIDDLE, yFraction);

		await expect.poll(() => readReadoutLines(container)).toEqual([name, 'time', value]);
	});
});
