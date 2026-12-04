<script lang="ts">
	import { MultiSelect } from '../../multi-select.ts';

	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' }
	];

	let value = $state<string[]>();
</script>

<MultiSelect
	bind:value
	label="Modes"
	{items}
	hint="Which modes apply"
	aria-disabled="true"
	aria-describedby="busy-reason"
/>
<p id="busy-reason">Busy</p>
