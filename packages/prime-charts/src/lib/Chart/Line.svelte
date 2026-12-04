<!--
@component
One series, drawn as a line clipped to the plot area. A `null` `y` breaks the line, and a point with no neighbor on either side draws as a dot. Its name, unit and color label it in the legend and the tooltip.
-->
<script lang="ts" generics="TXValue extends ChartXValue = Date">
	import type { ClassValue } from 'svelte/elements';
	import { DOT_RADIUS, buildLinePath, findLoneDots, splitPlacedRuns } from './line.ts';
	import type { ChartPoint, ChartXValue } from './point.ts';
	import { usePlot } from './usePlot.svelte.ts';

	interface Props {
		/** Labels the series in the legend and the tooltip. */
		name: string;
		/** The series to draw, in x order. A `null` `y` is a gap. */
		points: ChartPoint<TXValue>[];
		/** Shown after the series name in the legend, and after its value in the tooltip. */
		unit?: string;
		/** A CSS variable, such as `'--color-chart-series-4'`, drawn as `var(...)`. Defaults to `--color-chart-series-1` to `--color-chart-series-7` in the order the lines mount, wrapping after seven. */
		color?: `--${string}`;
		/** Shows the series' loading mark in the legend. */
		loading?: boolean;
		/** Lands on the line's path and on the dot of each lone point. */
		class?: ClassValue;
		/** Hides the series, which keeps its color and its position. Bindable, and the legend toggles it. Unbound, the line keeps the state itself. */
		hidden?: boolean;
	}

	let {
		name,
		points,
		unit,
		color,
		loading = false,
		class: className,
		hidden = $bindable()
	}: Props = $props();

	const { chart, plot, layout } = usePlot('Chart.Line');

	const series = chart.addSeries({
		name: () => name,
		unit: () => unit,
		color: () => color,
		loading: () => loading,
		points: () => points,
		hidden: {
			get: () => hidden ?? false,
			set: (value) => {
				hidden = value;
			}
		}
	});

	const runs = $derived(
		splitPlacedRuns(points, { x: layout.xScale, y: layout.yScale }, chart.xWindow.toNumber)
	);

	const path = $derived(buildLinePath(runs));
	const dots = $derived(findLoneDots(runs));

	plot.addLayer({ kind: 'svg', draw, isClippedToPlot: true });
</script>

{#snippet draw()}
	{#if !hidden}
		{#if path}
			<path class={['stroke-2', className]} style:stroke={series.color} d={path} fill="none" />
		{/if}
		{#each dots as dot, index (index)}
			<circle class={className} style:fill={series.color} cx={dot.x} cy={dot.y} r={DOT_RADIUS} />
		{/each}
	{/if}
{/snippet}
