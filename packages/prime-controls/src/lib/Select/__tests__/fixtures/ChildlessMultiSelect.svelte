<script lang="ts">
	import { MultiSelect } from '../../multi-select.ts';

	type Naming = { label: string; hint?: string } | { ariaLabel: string; hint?: string };

	const { naming }: { naming: Naming } = $props();

	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' },
		{ value: 'scale', label: 'Scale' }
	];

	let value = $state<string[]>();
</script>

{#if 'label' in naming}
	<MultiSelect
		bind:value
		label={naming.label}
		{items}
		hint={naming.hint}
		placeholder="Pick modes"
	/>
{:else}
	<MultiSelect
		bind:value
		aria-label={naming.ariaLabel}
		{items}
		hint={naming.hint}
		placeholder="Pick modes"
	/>
{/if}
<output data-testid="owner">{value?.join(',')}</output>
