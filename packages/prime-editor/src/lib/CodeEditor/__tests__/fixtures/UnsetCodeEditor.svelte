<script lang="ts">
	import CodeEditor from '../../CodeEditor.svelte';

	let value = $state<string>();
</script>

<CodeEditor bind:value aria-label="Robot config" />
<span data-testid="owner">{value ?? 'unset'}</span>
