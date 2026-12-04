<script lang="ts">
	import '../tailwind.css';

	import type { PaneNode } from '../../src/lib/layout.ts';
	import { layoutRoot } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { LayoutNode } from '../../src/lib/layout.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';

	interface Props {
		paneMinSize?: (pane: PaneNode<PaneData>) => { width: number; height: number };
	}

	const { paneMinSize }: Props = $props();

	let layout = $state<LayoutNode<PaneData> | undefined>(structuredClone(layoutRoot));
</script>

<div style="width: 800px; height: 600px">
	<Panes bind:layout class="size-full" {paneMinSize} paneLabel={(node) => node.data.label}>
		{#snippet pane(node)}
			<section aria-label={node.data.label} class="size-full" data-pane-id={node.id}>
				{node.data.label}
			</section>
		{/snippet}
	</Panes>
</div>
