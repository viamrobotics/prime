<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { ChartPoint } from '../../point.ts';
	import { Chart } from '../../chart.ts';

	interface Series {
		name: string;
		points: ChartPoint[];
		unit?: string;
		hidden?: boolean;
	}

	interface Props {
		series: Series[];
		formatX?: (value: Date) => string;
		formatY?: (value: number) => string;
		formatAxisX?: (value: Date) => string;
		formatAxisY?: (value: number) => string;
		hasTooltip?: boolean;
		hasAxes?: boolean;
		hasLegend?: boolean;
		isLegendFirst?: boolean;
		xMin?: Date | number;
		xMax?: Date | number;
		plotClass?: ClassValue;
	}

	let {
		series,
		formatX,
		formatY,
		formatAxisX,
		formatAxisY,
		hasTooltip = true,
		hasAxes = false,
		hasLegend = false,
		isLegendFirst = false,
		xMin,
		xMax,
		plotClass
	}: Props = $props();
</script>

<button type="button">Before</button>
<div style:width="400px" style:height="240px" data-testid="frame">
	<Chart aria-label="Readings" class="flex size-full flex-col" {xMin} {xMax}>
		{#if hasLegend && isLegendFirst}
			<Chart.Legend />
		{/if}
		<Chart.Plot class={['min-h-0 flex-1', plotClass]}>
			{#each series as entry (entry.name)}
				<Chart.Line
					name={entry.name}
					points={entry.points}
					unit={entry.unit}
					hidden={entry.hidden}
				/>
			{/each}
			{#if hasAxes}
				<Chart.XAxis class="x-part" format={formatAxisX} />
				<Chart.YAxis class="y-part" format={formatAxisY} />
			{/if}
			{#if hasTooltip}
				<Chart.Tooltip {formatX} {formatY} />
			{/if}
		</Chart.Plot>
		{#if hasLegend && !isLegendFirst}
			<Chart.Legend />
		{/if}
	</Chart>
</div>
<button type="button">After</button>
