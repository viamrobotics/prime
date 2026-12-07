<script lang="ts">
	import { useMapLibreEvent } from '../../useMapLibreEvent.svelte.ts';

	interface Props {
		onmove: () => void;
	}

	const { onmove }: Props = $props();

	useMapLibreEvent('move', () => onmove());
</script>
