<script lang="ts">
	import { Panes } from '../../src/lib/Panes/panes.ts';

	interface Props {
		label: string;
	}

	const { label }: Props = $props();

	let hasHeader = $state(true);
</script>

<button
	aria-label="Remove header of {label}"
	class="absolute top-0 left-0 z-10"
	type="button"
	onclick={() => (hasHeader = false)}
>
	Remove header
</button>
{#if hasHeader}
	<Panes.DragTrigger>
		<header class="absolute top-8 left-0 z-10 bg-light p-1" data-header={label}>
			<span>{label}</span>
			<button type="button">Hold</button>
		</header>
	</Panes.DragTrigger>
{/if}
