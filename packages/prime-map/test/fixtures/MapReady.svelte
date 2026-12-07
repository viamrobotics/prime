<script lang="ts">
	import type { Map } from 'maplibre-gl';

	import { onMount } from 'svelte';

	import { useMapLibre } from '../../src/lib/MapLibre/useMapLibre.svelte.ts';

	interface Props {
		oncreate: (map: Map) => void;
	}

	const { oncreate }: Props = $props();

	const context = useMapLibre();

	onMount(() => {
		oncreate(context.map);
	});
</script>
