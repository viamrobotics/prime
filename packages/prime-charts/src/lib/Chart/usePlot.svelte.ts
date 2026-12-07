import { getContext, setContext, type Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { getLayerCakeContext } from 'layercake';
import { createRegistry } from './registry.svelte.ts';
import type { ChartContext } from './useChart.svelte.ts';

// A Symbol key rather than `createContext`, so a missing plot can be detected and named.
const PLOT_KEY = Symbol('Chart.Plot');

const chartsWithPlot = new WeakSet<ChartContext>();

/** Room on each side of the plot area, in pixels. */
export interface ChartPadding {
	top: number;
	right: number;
	bottom: number;
	left: number;
}

export interface ChartLayer {
	/** `svg` paints inside the plot's svg in registration order, and `html` over the plot. */
	readonly kind: 'svg' | 'html';
	readonly draw: Snippet;
	/** Clips an `svg` layer to the plot area, for marks that a bound can cut. */
	readonly isClippedToPlot?: boolean;
	/**
	 * Room reserved around the plot area. The plot calls it on every layout, so a measuring part
	 * reads its live sizes inside it.
	 */
	readonly padding?: () => Partial<ChartPadding>;
}

/** Places a point's x, already converted to a number, and its y in the plot's pixels. */
export interface PlotPosition {
	x: (value: number) => number;
	y: (value: number) => number;
}

// Each `add*` and `set*` below registers during component initialization and drops the entry
// when the calling component unmounts.
interface PlotContext {
	readonly chart: ChartContext;
	readonly layers: readonly ChartLayer[];
	readonly attributes: HTMLAttributes<HTMLDivElement>;
	addLayer: (layer: ChartLayer) => void;
	setAttributes: (attributes: PlotAttributes) => void;
}

// The plot's measured size and scales, read live from the plot's LayerCake.
interface PlotLayout {
	readonly width: number;
	readonly height: number;
	readonly containerWidth: number;
	readonly xScale: PlotXScale;
	readonly yScale: PlotYScale;
	pointer: (event: MouseEvent) => [x: number, y: number];
}

// The members of d3's time scale the parts call, typed here so no declaration imports `d3-scale`.
interface PlotXScale {
	(value: Date | number): number;
}

// The members of d3's linear scale the parts call.
interface PlotYScale {
	(value: number): number;
	ticks: (count?: number) => number[];
	tickFormat: (count?: number) => (value: number) => string;
}

interface PlotPart {
	readonly chart: ChartContext;
	readonly plot: PlotContext;
	readonly layout: PlotLayout;
}

type PlotAttributes = () => HTMLAttributes<HTMLDivElement>;

/**
 * Sets the plot context. Call during component initialization.
 *
 * @throws From an effect, when `chart` already has a mounted plot.
 */
export function providePlot(chart: ChartContext): PlotContext {
	// Checked in an effect, after a `{#key}` or `{#if}` swap has torn the outgoing plot down.
	$effect(() => {
		if (chartsWithPlot.has(chart)) throw new Error('A Chart takes one Chart.Plot.');
		chartsWithPlot.add(chart);
		return () => {
			chartsWithPlot.delete(chart);
		};
	});

	const layers = createRegistry<ChartLayer>();
	const attributes = createRegistry<PlotAttributes>();

	return setContext(PLOT_KEY, {
		chart,
		get layers() {
			return layers.entries;
		},
		get attributes() {
			return Object.assign({}, ...attributes.entries.map((entry) => entry()));
		},
		addLayer: (layer) => layers.register(layer),
		setAttributes: (entry) => attributes.register(entry)
	});
}

/**
 * The chart, plot and layout for a part placed inside `Chart.Plot`. Call during component
 * initialization.
 *
 * @param part The part's name, such as `'Chart.Line'`, for the error message.
 * @throws When the part is not inside a `Chart.Plot`.
 */
export function usePlot(part: string): PlotPart {
	const plot = getContext<PlotContext | undefined>(PLOT_KEY);
	if (!plot) throw new Error(`${part} must be placed inside Chart.Plot.`);
	// Parts render inside the plot's LayerCake, so its context is present once the plot's is.
	const layout = getLayerCakeContext<{ x: PlotXScale; y: PlotYScale }>();
	return { chart: plot.chart, plot, layout };
}

export function isInsidePlot(): boolean {
	return getContext(PLOT_KEY) !== undefined;
}
