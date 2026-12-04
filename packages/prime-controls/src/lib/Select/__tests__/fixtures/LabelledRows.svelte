<script lang="ts">
	import { Select } from '../../select.ts';
	import TextField from '../../../TextField/TextField.svelte';

	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' }
	];

	let value = $state<string>();
	let text = $state<string>();
</script>

<div style="width: 256px">
	<TextField bind:value={text} label="Mode" />
	<Select bind:value label="Mode" {items} />
</div>
