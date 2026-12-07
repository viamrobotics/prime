<!--
@component
Horizontal grid lines at the y axis ticks, across the plot area.
-->
<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { usePlot } from './usePlot.svelte.ts';
	import { countYTicks } from './ticks.ts';

	interface Props {
		/** Lands on the group that holds the grid lines. */
		class?: ClassValue;
	}

	let { class: className }: Props = $props();

	const { plot, layout } = usePlot('Chart.Grid');

	const ticks = $derived(layout.yScale.ticks(countYTicks(layout.height)));

	plot.addLayer({ kind: 'svg', draw });
</script>

{#snippet draw()}
	<g class={className}>
		{#each ticks as tick (tick)}
			<line
				class="stroke-chart-grid"
				x2={layout.width}
				y1={layout.yScale(tick)}
				y2={layout.yScale(tick)}
			/>
		{/each}
	</g>
{/snippet}
