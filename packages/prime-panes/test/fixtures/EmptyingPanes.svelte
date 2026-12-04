<script lang="ts">
	import '../tailwind.css';

	import { layoutRoot } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { LayoutNode, PaneNode } from '../../src/lib/layout.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';

	interface Props {
		withEmpty?: boolean;
	}

	const { withEmpty = true }: Props = $props();

	let layout = $state<LayoutNode<PaneData> | undefined>(structuredClone(layoutRoot));
</script>

<button type="button" onclick={() => (layout = undefined)}>Clear layout</button>
{#snippet pane(node: PaneNode<PaneData>)}
	<section aria-label={node.data.label} class="size-full" data-testid="pane" data-pane-id={node.id}>
		{node.data.label}
	</section>
{/snippet}
{#snippet empty()}
	<p data-testid="empty">No panes</p>
{/snippet}
<div style="width: 800px; height: 600px">
	{#if withEmpty}
		<Panes bind:layout class="size-full" {pane} {empty} data-testid="root" />
	{:else}
		<Panes bind:layout class="size-full" {pane} data-testid="root" />
	{/if}
</div>
