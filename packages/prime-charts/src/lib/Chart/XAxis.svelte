<!--
@component
The time axis below the plot. Its line and tick marks are SVG in the `--color-chart-axis` color, and its tick labels are HTML. It reserves the label row's height at the bottom of the plot, and the overhang of its first and last labels on the left and right.
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import type { ClassValue } from 'svelte/elements';
	import { SvelteMap } from 'svelte/reactivity';
	import { scaleTime } from 'd3-scale';
	import { usePlot, type ChartLayer } from './usePlot.svelte.ts';
	import { computeMaxPadding } from './plot.ts';
	import { computeEdgeOverhang, TICK_SIZE, countXTicks } from './ticks.ts';

	interface Props {
		/** Lands on the label row. Its border box height, to the next whole pixel, plus the gap after the ticks, counts toward the plot's bottom gutter, and the gutter is the larger of that and what the other parts reserve. A margin does not count. */
		class?: ClassValue;
		/** Formats each tick label. Defaults to the time scale's own format. */
		format?: (value: Date) => string;
	}

	let { class: className, format }: Props = $props();

	const { chart, plot, layout } = usePlot('Chart.XAxis');

	let rowBox = $state<readonly ResizeObserverSize[]>();
	const labelWidths = new SvelteMap<number, number>();

	const labelLayer: ChartLayer = {
		kind: 'html',
		draw: labels,
		padding: () => ({ bottom: rowHeight, left: overhang.left, right: overhang.right })
	};

	const rowHeight = $derived(rowBox?.[0] ? Math.ceil(rowBox[0].blockSize) + TICK_SIZE : 0);
	const otherLayers = $derived(plot.layers.filter((layer) => layer !== labelLayer));
	const otherLeft = $derived(computeMaxPadding(otherLayers, 'left'));
	const otherRight = $derived(computeMaxPadding(otherLayers, 'right'));

	// The ticks and their places come from the domain and the room the other parts leave, never
	// from the drawing width, which the overhang narrows.
	const count = $derived(countXTicks(layout.containerWidth - otherLeft - otherRight));
	const unitScale = $derived(scaleTime().domain(chart.xWindow.domain).range([0, 1]));
	const ticks = $derived(unitScale.ticks(count));
	const formatLabel = $derived(format ?? unitScale.tickFormat(count));

	const overhang = $derived.by(() => {
		const first = ticks[0];
		const last = ticks.at(-1);
		if (!first || !last) return { left: 0, right: 0 };
		return computeEdgeOverhang({
			containerWidth: layout.containerWidth,
			left: otherLeft,
			right: otherRight,
			first: measureEdgeLabel(first),
			last: measureEdgeLabel(last)
		});
	});

	function measureEdgeLabel(tick: Date) {
		return { fraction: unitScale(tick), width: labelWidths.get(tick.getTime()) ?? 0 };
	}

	// Read once on attach as well, so a new edge label's width lands in the flush that adds it.
	function measureLabel(time: number): Attachment<HTMLElement> {
		return (node) => {
			function record() {
				labelWidths.set(time, node.getBoundingClientRect().width);
			}

			record();
			const observer = new ResizeObserver(record);
			observer.observe(node);
			return () => {
				observer.disconnect();
				labelWidths.delete(time);
			};
		};
	}

	plot.addLayer({ kind: 'svg', draw: axis });
	plot.addLayer(labelLayer);
	chart.setAxisFormatter('x', () => format);
</script>

{#snippet axis()}
	<g transform="translate(0, {layout.height})">
		<line x1="0" x2={layout.width} class="stroke-chart-axis" />
		{#each ticks as tick (tick.getTime())}
			<line
				x1={layout.xScale(tick)}
				x2={layout.xScale(tick)}
				y2={TICK_SIZE}
				class="stroke-chart-axis"
			/>
		{/each}
	</g>
{/snippet}

{#snippet labels()}
	<!-- One level deeper than the y label column, so a y gutter change that resizes this row is
	delivered in the same ResizeObserver pass. -->
	<div class="contents text-xs text-chart-axis-label">
		<div class="absolute top-full left-0 w-max" style:padding-top="{TICK_SIZE}px">
			<div class={['grid', className]} bind:borderBoxSize={rowBox}>
				{#each ticks as tick (tick.getTime())}
					<span
						class="col-start-1 row-start-1 [justify-self:left] whitespace-nowrap"
						style:transform="translateX(calc({layout.xScale(tick)}px - 50%))"
						{@attach measureLabel(tick.getTime())}
					>
						{formatLabel(tick)}
					</span>
				{/each}
			</div>
		</div>
	</div>
{/snippet}
