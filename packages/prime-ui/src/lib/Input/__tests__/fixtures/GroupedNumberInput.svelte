<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	import { Input } from '../../input.ts';
	import { NumberInput } from '../../number-input.ts';

	interface Props {
		hasStepper?: boolean;
		groupClass?: ClassValue;
		value?: number;
	}

	let { hasStepper = true, groupClass, value = $bindable(1) }: Props = $props();
</script>

<Input.Group class={groupClass} data-testid="group">
	<NumberInput bind:value aria-label="Length" />
	<span class="shrink-0 text-subtle-2" data-testid="suffix">mm</span>
	{#if hasStepper}
		<NumberInput.Stepper />
	{/if}
</Input.Group>
