import type { MapEventType } from 'maplibre-gl';

import { useMapLibre } from './useMapLibre.svelte.ts';

/**
 * Listens to an event on the enclosing `<MapLibre>` map until the calling component unmounts.
 * Call it during the initialization of a component rendered inside one.
 */
export function useMapLibreEvent<T extends keyof MapEventType>(
	type: T,
	listener: (event: MapEventType[T]) => void
): void {
	const context = useMapLibre();

	$effect(() => {
		const map = context.map;
		map.on(type, listener);
		return () => {
			map.off(type, listener);
		};
	});
}
