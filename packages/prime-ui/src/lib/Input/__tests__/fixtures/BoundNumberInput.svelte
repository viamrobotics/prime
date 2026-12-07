<script lang="ts">
	import NumberInput from '../../NumberInput.svelte';

	let value = $state<number | undefined>(3);
</script>

<NumberInput bind:value aria-label="Quantity" />
<span data-testid="owner">{JSON.stringify(value) ?? 'undefined'}</span>
