import type { ChartLayer, ChartPadding } from './usePlot.svelte.ts';

/** Half the line stroke, in pixels, so a line along a plot edge keeps its full width. */
export const CLIP_OVERHANG = 1;

export function filterLayersByKind(
	layers: readonly ChartLayer[],
	kind: ChartLayer['kind']
): readonly ChartLayer[] {
	return layers.filter((layer) => layer.kind === kind);
}

/** Each side takes the most any layer reserves on it, never the sum. */
export function computePlotPadding(layers: readonly ChartLayer[]): ChartPadding {
	return {
		top: computeMaxPadding(layers, 'top'),
		right: computeMaxPadding(layers, 'right'),
		bottom: computeMaxPadding(layers, 'bottom'),
		left: computeMaxPadding(layers, 'left')
	};
}

export function computeMaxPadding(layers: readonly ChartLayer[], side: keyof ChartPadding): number {
	let max = 0;
	for (const layer of layers) {
		max = Math.max(max, layer.padding?.()[side] ?? 0);
	}

	return max;
}
