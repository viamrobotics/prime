<!--
@component
A latitude field and a longitude field, grouped and named as one pair. A typed number calls
`oninput` with the new pair, and an empty, partial, or out-of-range entry calls nothing. Latitude
runs from -90 to 90, and the keys and the scrub clamp to it. Longitude has no bound, because
`LngLat` wraps it.

```svelte
<LngLatInput {lng} {lat} oninput={(next) => map.jumpTo({ center: next })} />
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	import { NumberField } from '@viamrobotics/prime-controls';
	import { LngLat } from 'maplibre-gl';

	import { MAX_LAT, MIN_LAT } from './lng-lat-input.ts';

	interface Props {
		/** The accessible name of the pair. @default 'Latitude, longitude' */
		label?: string;
		/** Whether both fields are read-only. @default false */
		readonly?: boolean;
		/** The id of the element that describes both fields. */
		'aria-describedby'?: string;
		/** The longitude in degrees. */
		lng?: number;
		/** The latitude in degrees. */
		lat?: number;
		/** Content after the two fields, such as a button. */
		children?: Snippet;
		/**
		 * Called with the new pair when the longitude takes a finite number or the latitude takes a
		 * finite number from -90 to 90.
		 */
		oninput: (lngLat: LngLat) => void;
	}

	const {
		label,
		readonly = false,
		'aria-describedby': describedby,
		lng,
		lat,
		children,
		oninput
	}: Props = $props();

	function setLat(value: number | undefined) {
		if (value !== undefined && Number.isFinite(value) && value >= MIN_LAT && value <= MAX_LAT) {
			oninput(new LngLat(lng ?? 0, value));
		}
	}

	function setLng(value: number | undefined) {
		if (value !== undefined && Number.isFinite(value)) {
			oninput(new LngLat(value, lat ?? 0));
		}
	}
</script>

<div aria-label={label ?? 'Latitude, longitude'} class="flex items-end gap-1.5" role="group">
	<NumberField
		bind:value={() => lat, setLat}
		label="Lat"
		class="min-w-0 flex-1"
		suffix="°"
		min={MIN_LAT}
		max={MAX_LAT}
		step={1}
		{readonly}
		aria-describedby={describedby}
	/>
	<NumberField
		bind:value={() => lng, setLng}
		label="Lng"
		class="min-w-0 flex-1"
		suffix="°"
		step={1}
		{readonly}
		aria-describedby={describedby}
	/>
	{@render children?.()}
</div>
