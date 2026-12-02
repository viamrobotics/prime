const TIME_FORMAT = new Intl.DateTimeFormat(undefined, {
	dateStyle: 'medium',
	timeStyle: 'medium'
});

const VALUE_FORMAT = new Intl.NumberFormat();

interface LabeledSeries {
	readonly name: string;
	readonly unit: string | undefined;
}

// The fallback when neither a part's own time format nor the x axis's is given.
export function formatTimeByDefault(value: Date): string {
	return TIME_FORMAT.format(value);
}

// The fallback when neither a part's own value format nor the y axis's is given.
export function formatValueByDefault(value: number): string {
	return VALUE_FORMAT.format(value);
}

// A series as the legend names it, `cell-01 (°)`.
export function formatSeriesLabel(series: LabeledSeries): string {
	return series.unit ? `${series.name} (${series.unit})` : series.name;
}
