<!--
@component
Shows the active point inside [`Chart.Plot`](./Plot.svelte): the series color, its name, the time, and the value followed by the unit. Placing it makes the plot a tab stop while a visible series has a point inside the x window. The pointer picks the nearest point of a visible series, and the arrow keys move between points and series. A polite live region announces each point the keyboard reaches, and `Escape` hides the tooltip.
-->
<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { ChartSeries } from './useChart.svelte.ts';
	import { usePlot } from './usePlot.svelte.ts';
	import { formatTimeByDefault, formatValueByDefault } from './formats.ts';
	import {
		findFirstPoint,
		isAvailable,
		isNavigationKey,
		findNearestPoint,
		step,
		type ActivePoint
	} from './navigation.ts';
	import { placeReadout } from './tooltip.ts';

	interface Props {
		/** Lands on the visible readout box. */
		class?: ClassValue;
		/** Formats the time. Defaults to the x axis's `format`, then a full date and time with seconds. */
		formatX?: (value: Date) => string;
		/** Formats the value. Defaults to the y axis's `format`, then `Intl.NumberFormat`. */
		formatY?: (value: number) => string;
	}

	let { class: className, formatX, formatY }: Props = $props();

	const id = $props.id();
	const instructionsId = `${id}-instructions`;

	const { chart, plot, layout } = usePlot('Chart.Tooltip');

	let chosen = $state.raw<ActivePoint<ChartSeries>>();
	let isShown = $state(false);
	let isAnnounced = $state(false);
	let readoutWidth = $state(0);
	let readoutHeight = $state(0);

	const plotPosition = $derived({ x: layout.xScale, y: layout.yScale });

	const active = $derived(
		chosen && isAvailable(chart.series, chosen, chart.xWindow) ? chosen : undefined
	);

	const isInteractive = $derived(
		findFirstPoint(chart.series, plotPosition, chart.xWindow) !== undefined
	);

	const isVisible = $derived(isShown && isInteractive);
	const formatTime = $derived(formatX ?? chart.axisFormatters.x ?? formatTimeByDefault);
	const formatValue = $derived(formatY ?? chart.axisFormatters.y ?? formatValueByDefault);

	const reading = $derived.by(() => {
		const point = active?.series.points[active.index];
		if (!active || !point || point.y === null) return undefined;
		const time = chart.xWindow.toNumber(point.x);
		const value = formatValue(point.y);
		return {
			series: active.series,
			x: layout.xScale(time),
			y: layout.yScale(point.y),
			time: formatTime(new Date(time)),
			value: active.series.unit ? `${value} ${active.series.unit}` : value
		};
	});

	const announcement = $derived(
		reading && isVisible && isAnnounced
			? `${reading.series.name}, ${reading.time}, ${reading.value}`
			: ''
	);

	const placement = $derived(
		reading && placeReadout(reading, { width: readoutWidth, height: readoutHeight }, layout)
	);

	function show(point: ActivePoint<ChartSeries> | undefined, isFromKeyboard: boolean) {
		if (!point) return;
		chosen = point;
		isShown = true;
		isAnnounced = isFromKeyboard;
	}

	function hide() {
		isShown = false;
		isAnnounced = false;
	}

	// On the window, so `Escape` also dismisses a readout the pointer shows without moving it, as WCAG 1.4.13 asks.
	function onWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') hide();
	}

	function onkeydown(event: KeyboardEvent) {
		if (!isNavigationKey(event.key)) return;
		event.preventDefault();
		show(
			active
				? step(chart.series, active, event.key, plotPosition, chart.xWindow)
				: findFirstPoint(chart.series, plotPosition, chart.xWindow),
			true
		);
	}

	function onpointermove(event: PointerEvent) {
		const position = layout.pointer(event);
		show(findNearestPoint(chart.series, position, plotPosition, chart.xWindow), false);
	}

	// Losing the tab stop also drops the blur and pointer-leave handlers, so `hide` runs here, or the readout would come back with the points.
	$effect(() => {
		if (!isInteractive) hide();
	});

	plot.setAttributes(() =>
		isInteractive
			? {
					role: 'application',
					tabindex: 0,
					'aria-describedby': instructionsId,
					onfocus: () =>
						show(active ?? findFirstPoint(chart.series, plotPosition, chart.xWindow), true),
					onblur: hide,
					onkeydown,
					onpointermove,
					onpointerleave: hide
				}
			: {}
	);

	plot.addLayer({ kind: 'html', draw: readout });
</script>

{#snippet readout()}
	{#if isVisible && reading && placement}
		<span
			data-part="tooltip-marker"
			aria-hidden="true"
			class="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
			style:left="{reading.x}px"
			style:top="{reading.y}px"
			style:background-color={reading.series.color}
		></span>
		<div
			data-part="tooltip"
			aria-hidden="true"
			bind:clientWidth={readoutWidth}
			bind:clientHeight={readoutHeight}
			class={['absolute w-max rounded-sm bg-gray-9 px-2 py-1 text-xs text-white', className]}
			style:left="{placement.left}px"
			style:top="{placement.top}px"
		>
			<div class="flex items-center gap-1.5">
				<span
					data-part="tooltip-swatch"
					class="size-2.5 shrink-0 rounded-sm"
					style:background-color={reading.series.color}
				></span>
				<span>{reading.series.name}</span>
			</div>
			<div>{reading.time}</div>
			<div class="font-semibold">{reading.value}</div>
		</div>
	{/if}
{/snippet}

<svelte:window onkeydowncapture={onWindowKeydown} />

<div role="status" aria-live="polite" aria-atomic="true" class="sr-only">{announcement}</div>
{#if isInteractive}
	<p id={instructionsId} class="sr-only">
		Left and right arrows move between points. Up and down arrows move between series. Home and End
		go to the leftmost and rightmost point. Page Up and Page Down move by a tenth of the series.
		Escape hides the tooltip.
	</p>
{/if}
