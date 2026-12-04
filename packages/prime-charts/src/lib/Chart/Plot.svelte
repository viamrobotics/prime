<!--
@component
The drawing area, which owns the scales, the tab stop, and the loading and empty overlays. Place [`Chart.Line`](./Line.svelte), [`Chart.XAxis`](./XAxis.svelte), [`Chart.YAxis`](./YAxis.svelte), [`Chart.Grid`](./Grid.svelte) and [`Chart.Tooltip`](./Tooltip.svelte) inside it, and only one plot in a `Chart`.

The plot measures the size its `class` gives it and has none of its own, so a plot with no height draws nothing. It draws inside its content box, so padding in its `class` insets the drawing. Every other attribute of a `div` passes through to its root.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAttributes } from 'svelte/elements';
	import { scaleLinear } from 'd3-scale';
	import { Html, LayerCake, Svg } from 'layercake';
	import { useChart } from './useChart.svelte.ts';
	import { providePlot } from './usePlot.svelte.ts';
	import { collectDomainPoints, hasData, computeYDomain } from './domain.ts';
	import { CLIP_OVERHANG, filterLayersByKind, computePlotPadding } from './plot.ts';
	import { X_SCALES } from './x-scales.ts';
	import { countYTicks } from './ticks.ts';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		/** Lands on the plot's root element. The consumer sizes the plot through it, and the plot draws inside its content box. */
		class?: ClassValue;
		/** The drawing parts, such as `Chart.Line`, `Chart.XAxis` and `Chart.Tooltip`. */
		children?: Snippet;
	}

	let { class: className, children, ...rest }: Props = $props();

	const id = $props.id();
	const clipId = `${id}-plot`;

	const chart = useChart('Chart.Plot');
	const plot = providePlot(chart);
	const settings = chart.settings;

	let plotWidth = $state(0);
	let plotHeight = $state(0);

	const yScale = scaleLinear();
	const xScale = $derived(X_SCALES[settings.x].scale());
	const points = $derived(collectDomainPoints(chart.series));
	const xDomain = $derived([...chart.xWindow.domain]);
	const isEmpty = $derived(!hasData(chart.series, chart.xWindow.toNumber));
	const padding = $derived(computePlotPadding(plot.layers));
	const yTicks = $derived(countYTicks(plotHeight - padding.top - padding.bottom));
	const yDomain = $derived(
		computeYDomain(points, chart.xWindow.toNumber, settings.yMin, settings.yMax, yTicks)
	);

	const clipBox = $derived({
		width: Math.max(0, plotWidth - padding.left - padding.right) + 2 * CLIP_OVERHANG,
		height: Math.max(0, plotHeight - padding.top - padding.bottom) + 2 * CLIP_OVERHANG
	});

	const attributes = $derived(plot.attributes);
	// A focusable plot is a named widget of its own, so it carries the chart's accessible name.
	const plotName = $derived(attributes.role ? settings.accessibleName : {});
</script>

<div {...rest} class={['focus-ring', className]} data-part="plot" {...plotName} {...attributes}>
	<div bind:clientWidth={plotWidth} bind:clientHeight={plotHeight} class="relative size-full">
		<LayerCake {xScale} {yScale} {xDomain} {yDomain} {padding}>
			<Svg>
				{#snippet defs()}
					<clipPath id={clipId}>
						<rect
							x={-CLIP_OVERHANG}
							y={-CLIP_OVERHANG}
							width={clipBox.width}
							height={clipBox.height}
						/>
					</clipPath>
				{/snippet}
				{#if !isEmpty}
					{#each filterLayersByKind(plot.layers, 'svg') as layer (layer)}
						{#if layer.isClippedToPlot}
							<g clip-path="url(#{clipId})">{@render layer.draw()}</g>
						{:else}
							{@render layer.draw()}
						{/if}
					{/each}
				{/if}
			</Svg>
			<Html pointerEvents={false}>
				{#if !isEmpty}
					{#each filterLayersByKind(plot.layers, 'html') as layer (layer)}
						{@render layer.draw()}
					{/each}
				{/if}
			</Html>
			{@render children?.()}
		</LayerCake>
		{#if settings.loading}
			<div class="absolute inset-0 bg-white/60" data-part="loading"></div>
		{:else if isEmpty}
			<div
				class="absolute inset-0 flex items-center justify-center text-sm text-subtle-1"
				data-part="empty"
			>
				{#if settings.empty}
					{@render settings.empty()}
				{:else}
					No data
				{/if}
			</div>
		{/if}
	</div>
</div>
