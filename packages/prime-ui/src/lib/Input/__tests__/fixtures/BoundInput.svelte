<script lang="ts">
	import Input from '../../Input.svelte';

	let value = $state('');
</script>

<Input bind:value aria-label="Name" />
<span data-testid="owner">{value}</span>
