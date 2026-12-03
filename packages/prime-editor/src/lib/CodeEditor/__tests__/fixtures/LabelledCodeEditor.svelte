<script lang="ts">
	import CodeEditor from '../../CodeEditor.svelte';

	interface Props {
		isSplit?: boolean;
		labelledby?: string;
		label?: string;
	}

	const { isSplit = false, labelledby = 'query-label', label }: Props = $props();
</script>

<span id="query-label">Query</span>
<span id="other-label">Other</span>
<CodeEditor
	value="SELECT 1"
	original={isSplit ? 'SELECT 2' : undefined}
	diff={isSplit ? 'split' : 'unified'}
	language="sql"
	aria-label={label}
	aria-labelledby={labelledby}
/>
