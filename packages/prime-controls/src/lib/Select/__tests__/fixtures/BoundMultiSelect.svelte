<script lang="ts">
	import { MultiSelect } from '../../multi-select.ts';

	let { disabled }: { disabled?: boolean } = $props();

	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' },
		{ value: 'scale', label: 'Scale' }
	];

	let value = $state<string[]>(['move']);
</script>

<MultiSelect bind:value {items} {disabled}>
	<MultiSelect.Trigger aria-label="Modes">
		<MultiSelect.Value placeholder="Pick modes" />
	</MultiSelect.Trigger>
	<MultiSelect.Content>
		<MultiSelect.Viewport>
			<MultiSelect.Items />
		</MultiSelect.Viewport>
	</MultiSelect.Content>
</MultiSelect>
<output data-testid="owner">{value.join(',')}</output>
