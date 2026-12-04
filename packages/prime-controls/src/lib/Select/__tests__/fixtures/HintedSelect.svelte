<script lang="ts">
	import { Select } from '../../select.ts';

	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' }
	];

	let value = $state<string>();
</script>

<Select bind:value aria-label="Mode" {items} hint="How the gizmo moves the part" />
