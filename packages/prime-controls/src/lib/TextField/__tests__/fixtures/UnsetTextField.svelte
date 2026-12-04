<script lang="ts">
	import TextField from '../../TextField.svelte';

	let value = $state<string | undefined>();
</script>

<TextField bind:value label="Pin" />
<span data-testid="owner">{JSON.stringify(value ?? null)}</span>
