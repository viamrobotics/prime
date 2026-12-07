const PALETTE = [
	'--color-chart-series-1',
	'--color-chart-series-2',
	'--color-chart-series-3',
	'--color-chart-series-4',
	'--color-chart-series-5',
	'--color-chart-series-6',
	'--color-chart-series-7'
] as const;

// The override, else the palette slot of the order the line mounted in, wrapping after seven.
// `index` is -1 until the line mounts, which takes the first slot.
export function resolveSeriesColor(override: `--${string}` | undefined, index: number): string {
	const slot = PALETTE[Math.max(0, index) % PALETTE.length];
	return `var(${override ?? slot})`;
}
