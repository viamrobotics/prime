<script lang="ts">
	import type { Map } from 'maplibre-gl';

	import { LngLat } from 'maplibre-gl';

	import MapFrame from '../../../../../test/fixtures/MapFrame.svelte';
	import DirectionalMarker from '../../../Marker/DirectionalMarker.svelte';
	import MapLibreMarker from '../../../Marker/Marker.svelte';
	import CenterControls from '../../CenterControls.svelte';
	import FollowControls from '../../FollowControls.svelte';
	import NavigationControls from '../../NavigationControls.svelte';
	import SatelliteControls from '../../SatelliteControls.svelte';

	type Part = 'center' | 'follow' | 'navigation' | 'satellite' | 'marker' | 'directional-marker';

	interface Props {
		parts: Part[];
		lng?: number;
		lat?: number;
		storageKey?: string;
		showZoom?: boolean;
		readonly?: boolean;
		'aria-describedby'?: string;
		following?: boolean;
		onCreate: (map: Map) => void;
	}

	let {
		parts,
		lng,
		lat,
		storageKey,
		showZoom,
		readonly,
		'aria-describedby': describedby,
		following = $bindable(),
		onCreate
	}: Props = $props();
</script>

<MapFrame center={new LngLat(0, 0)} zoom={4} {onCreate}>
	{#if parts.includes('center')}
		<CenterControls {storageKey} {readonly} aria-describedby={describedby} />
	{/if}
	{#if parts.includes('follow')}
		<FollowControls bind:following {lng} {lat} />
	{/if}
	{#if parts.includes('navigation')}
		<NavigationControls {showZoom} />
	{/if}
	{#if parts.includes('satellite')}
		<SatelliteControls />
	{/if}
	{#if parts.includes('marker')}
		<MapLibreMarker lng={lng ?? 0} lat={lat ?? 0} rotation={45} />
	{/if}
	{#if parts.includes('directional-marker')}
		<DirectionalMarker lng={lng ?? 0} lat={lat ?? 0} />
	{/if}
</MapFrame>
