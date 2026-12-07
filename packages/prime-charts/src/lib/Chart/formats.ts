const timeFormat = new Intl.DateTimeFormat(undefined, {
	dateStyle: 'medium',
	timeStyle: 'medium'
});

const valueFormat = new Intl.NumberFormat();

interface LabeledSeries {
	readonly name: string;
	readonly unit: string | undefined;
}

/**
 * A medium date and time, the fallback when neither a part's own time format nor the x axis's is
 * given.
 */
export function formatTimeByDefault(value: Date): string {
	return timeFormat.format(value);
}

/**
 * `Intl.NumberFormat` in the default locale, the fallback when neither a part's own value format
 * nor the y axis's is given.
 */
export function formatValueByDefault(value: number): string {
	return valueFormat.format(value);
}

/** A series as the legend names it, such as `cell-01 (°)`. An empty unit is left out. */
export function formatSeriesLabel(series: LabeledSeries): string {
	return series.unit ? `${series.name} (${series.unit})` : series.name;
}
