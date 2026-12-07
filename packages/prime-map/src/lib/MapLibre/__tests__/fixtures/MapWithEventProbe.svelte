<script lang="ts">
	import type { Map } from 'maplibre-gl';

	import EventProbe from './EventProbe.svelte';
	import MapFrame from '../../../../../test/fixtures/MapFrame.svelte';

	interface Props {
		listening: boolean;
		onmove: () => void;
		oncreate: (map: Map) => void;
	}

	const { listening, onmove, oncreate }: Props = $props();
</script>

<MapFrame {oncreate}>
	{#if listening}
		<EventProbe {onmove} />
	{/if}
</MapFrame>
