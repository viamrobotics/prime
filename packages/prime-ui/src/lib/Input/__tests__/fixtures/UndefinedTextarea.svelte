<script lang="ts">
	import Textarea from '../../Textarea.svelte';

	let value = $state<string | undefined>(undefined);
</script>

<Textarea bind:value aria-label="Notes" />
<span data-testid="owner">{JSON.stringify(value)}</span>
