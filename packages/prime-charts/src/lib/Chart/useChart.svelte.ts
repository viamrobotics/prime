import { getContext, setContext, type Snippet } from 'svelte';
import { collectDomainPoints, computeXDomain } from './domain.ts';
import type { ChartPoint, ChartXValue } from './point.ts';
import { resolveSeriesColor } from './palette.ts';
import { createRegistry, type Registry } from './registry.svelte.ts';
import type { ChartScale } from './scale.ts';
import { isInsidePlot } from './usePlot.svelte.ts';
import { X_SCALES, type XWindow } from './x-scales.ts';

// A Symbol key rather than `createContext`, so a missing chart can be detected and named.
const CHART_KEY = Symbol('Chart');

/**
 * A registered series. Every field reads the line's live props, and `hidden` writes through to
 * the line's bindable prop.
 */
export interface ChartSeries {
	readonly name: string;
	readonly unit: string | undefined;
	/** The resolved paint, `var(--...)`, from `resolveSeriesColor`. */
	readonly color: string;
	readonly loading: boolean;
	readonly points: readonly ChartPoint<ChartXValue>[];
	hidden: boolean;
}

/**
 * Each `add*` and `set*` registers during component initialization and drops the entry when the
 * calling component unmounts.
 */
export interface ChartContext {
	readonly settings: ChartSettings;
	readonly series: readonly ChartSeries[];
	readonly visibleSeries: readonly ChartSeries[];
	/** The `format` each axis part gives, the last registered when there are several. */
	readonly axisFormatters: Readonly<AxisFormatters>;
	/** The drawn x window, from the bounds and the series the domain reads. */
	readonly xWindow: XWindow;
	addSeries: (options: SeriesOptions) => ChartSeries;
	setAxisFormatter: <TDimension extends keyof AxisFormatters>(
		dimension: TDimension,
		formatter: () => AxisFormatters[TDimension]
	) => void;
}

interface AxisFormatters {
	x: ((value: Date) => string) | undefined;
	y: ((value: number) => string) | undefined;
}

// What a `Chart.Line` registers: a thunk over each live prop, and `hidden` as a get and set pair
// over the line's bindable prop.
interface SeriesOptions {
	name: () => string;
	unit: () => string | undefined;
	color: () => `--${string}` | undefined;
	loading: () => boolean;
	points: () => readonly ChartPoint<ChartXValue>[];
	hidden: { get: () => boolean; set: (value: boolean) => void };
}

interface ChartAccessibleName {
	readonly 'aria-label'?: string;
	readonly 'aria-labelledby'?: string;
}

// The root's props that `Chart.Plot` draws with.
interface ChartSettings {
	readonly x: ChartScale;
	readonly xMin: Date | number | undefined;
	readonly xMax: Date | number | undefined;
	readonly yMin: number | undefined;
	readonly yMax: number | undefined;
	readonly loading: boolean;
	readonly empty: Snippet | undefined;
	readonly accessibleName: ChartAccessibleName;
}

type ChartOptions = {
	readonly [TKey in keyof ChartSettings]: () => ChartSettings[TKey];
};

/** Sets the chart context. Call during component initialization. */
export function provideChart(options: ChartOptions): ChartContext {
	const settings = createSettings(options);
	const series = createRegistry<ChartSeries>();
	const xFormatters = createRegistry<() => AxisFormatters['x']>();
	const yFormatters = createRegistry<() => AxisFormatters['y']>();
	const toNumber = $derived(X_SCALES[settings.x].toNumber);
	const windowDomain = $derived(
		computeXDomain(collectDomainPoints(series.entries), toNumber, settings.xMin, settings.xMax)
	);

	return setContext(CHART_KEY, {
		settings,
		get series() {
			return series.entries;
		},
		get visibleSeries() {
			return series.entries.filter((entry) => !entry.hidden);
		},
		get axisFormatters() {
			return { x: xFormatters.entries.at(-1)?.(), y: yFormatters.entries.at(-1)?.() };
		},
		get xWindow() {
			return { domain: windowDomain, toNumber };
		},
		addSeries: (options) => {
			const entry = createSeries(series, options);
			series.register(entry);
			return entry;
		},
		setAxisFormatter: (dimension, formatter) => {
			if (dimension === 'x') xFormatters.register(formatter as () => AxisFormatters['x']);
			else yFormatters.register(formatter as () => AxisFormatters['y']);
		}
	});
}

/**
 * For the parts placed inside `Chart` and outside `Chart.Plot`. A part inside the plot reaches
 * the chart through `usePlot`.
 *
 * @throws When the part is placed outside `Chart` or inside `Chart.Plot`. The error names `part`.
 */
export function useChart(part: string): ChartContext {
	const context = getContext<ChartContext | undefined>(CHART_KEY);
	if (!context) throw new Error(`${part} must be placed inside Chart.`);
	if (isInsidePlot()) throw new Error(`${part} must be placed outside Chart.Plot.`);
	return context;
}

function createSettings(options: ChartOptions): ChartSettings {
	return {
		get x() {
			return options.x();
		},
		get xMin() {
			return options.xMin();
		},
		get xMax() {
			return options.xMax();
		},
		get yMin() {
			return options.yMin();
		},
		get yMax() {
			return options.yMax();
		},
		get loading() {
			return options.loading();
		},
		get empty() {
			return options.empty();
		},
		get accessibleName() {
			return options.accessibleName();
		}
	};
}

function createSeries(registry: Registry<ChartSeries>, options: SeriesOptions): ChartSeries {
	const series: ChartSeries = {
		get name() {
			return options.name();
		},
		get unit() {
			return options.unit();
		},
		get color() {
			return resolveSeriesColor(options.color(), registry.entries.indexOf(series));
		},
		get loading() {
			return options.loading();
		},
		get points() {
			return options.points();
		},
		get hidden() {
			return options.hidden.get();
		},
		set hidden(value) {
			options.hidden.set(value);
		}
	};

	return series;
}
