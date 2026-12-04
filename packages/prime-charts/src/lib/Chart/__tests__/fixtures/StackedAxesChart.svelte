<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { ChartPoint } from '../../point.ts';
	import { Chart } from '../../chart.ts';

	interface Props {
		points: ChartPoint[];
		yClass?: ClassValue;
	}

	let { points, yClass }: Props = $props();

	const charts = [
		{ name: 'narrow', format: (value: number) => `${value}` },
		{ name: 'wide', format: (value: number) => `${value} units` }
	];
</script>

<div class="flex w-[400px] flex-col">
	{#each charts as chart (chart.name)}
		<div class="h-40" data-testid={chart.name}>
			<Chart aria-label="Readings" class="flex size-full flex-col">
				<Chart.Plot class="min-h-0 flex-1">
					<Chart.Line name="Reading" {points} />
					<Chart.XAxis />
					<Chart.YAxis class={['y-part', yClass]} format={chart.format} />
				</Chart.Plot>
			</Chart>
		</div>
	{/each}
</div>
