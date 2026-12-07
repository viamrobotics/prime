<!--
@component
The value axis on the left of the plot. Its line and tick marks are SVG in the `--color-chart-axis` color, and its tick labels are HTML. It reserves the label column's width on the left, and half a label height at the top and bottom. One y axis serves every series and shows no unit of its own.
-->
<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { usePlot } from './usePlot.svelte.ts';
	import { TICK_SIZE, Y_LABEL_GAP, countYTicks } from './ticks.ts';

	interface Props {
		/** Lands on the label column. Its border box width, to the next whole pixel, plus the gap after the ticks, counts toward the plot's left gutter, and the gutter is the larger of that and what the other parts reserve. A margin does not count. */
		class?: ClassValue;
		/** Formats each tick label. A consumer whose series share a unit adds it here. */
		format?: (value: number) => string;
	}

	let { class: className, format }: Props = $props();

	const { chart, plot, layout } = usePlot('Chart.YAxis');

	let column = $state<HTMLElement>();
	let columnBox = $state<readonly ResizeObserverSize[]>();

	const contentTop = $derived.by(() => {
		if (!column || !columnBox) return 0;
		const style = getComputedStyle(column);
		return parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
	});

	const columnWidth = $derived(
		columnBox?.[0] ? Math.ceil(columnBox[0].inlineSize) + Y_LABEL_GAP : 0
	);

	const halfLabel = $derived(columnBox?.[0] ? Math.ceil(columnBox[0].blockSize / 2) : 0);
	const count = $derived(countYTicks(layout.height));
	const ticks = $derived(layout.yScale.ticks(count));
	const formatLabel = $derived(format ?? layout.yScale.tickFormat(count));

	plot.addLayer({ kind: 'svg', draw: axis });
	plot.addLayer({
		kind: 'html',
		draw: labels,
		padding: () => ({ left: columnWidth, top: halfLabel, bottom: halfLabel })
	});

	chart.setAxisFormatter('y', () => format);
</script>

{#snippet axis()}
	<g>
		<line class="stroke-chart-axis" y1="0" y2={layout.height} />
		{#each ticks as tick (tick)}
			<line
				class="stroke-chart-axis"
				x2={-TICK_SIZE}
				y1={layout.yScale(tick)}
				y2={layout.yScale(tick)}
			/>
		{/each}
	</g>
{/snippet}

{#snippet labels()}
	<div
		class="absolute top-0 right-full w-max text-xs text-chart-axis-label"
		style:padding-right="{Y_LABEL_GAP}px"
	>
		<div bind:this={column} bind:borderBoxSize={columnBox} class={['grid', className]}>
			{#each ticks as tick (tick)}
				<span
					class="col-start-1 row-start-1 [justify-self:right] whitespace-nowrap"
					style:transform="translateY(calc({layout.yScale(tick)}px - 50% - {contentTop}px))"
				>
					{formatLabel(tick)}
				</span>
			{/each}
		</div>
	</div>
{/snippet}
