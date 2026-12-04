<script lang="ts">
	import '../tailwind.css';

	import { createFloatLayout } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { LayoutNode } from '../../src/lib/layout.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';

	interface Props {
		initial?: LayoutNode<PaneData> | undefined;
		vetoesWrites?: boolean;
		dragTarget?: 'float' | 'stack';
		floatingMoveTarget?: 'pane' | 'stack' | 'float';
		reorderable?: boolean;
	}

	const {
		initial = createFloatLayout(),
		vetoesWrites = false,
		dragTarget = 'float',
		floatingMoveTarget,
		reorderable
	}: Props = $props();

	let layout = $derived<LayoutNode<PaneData> | undefined>(initial);
	let writes = $state(0);

	export function readLayout() {
		return layout;
	}

	export function readWrites() {
		return writes;
	}
</script>

<div style="width: 800px; height: 600px">
	<Panes
		bind:layout={
			() => layout,
			(next) => {
				writes += 1;
				if (vetoesWrites) return;
				layout = next;
			}
		}
		{reorderable}
		paneLabel={(node) => node.data.label}
		class="size-full"
	>
		{#snippet pane(node, state)}
			<section aria-label={node.data.label} data-pane-id={node.id} class="flex size-full flex-col">
				<Panes.DragTrigger target={dragTarget}>
					<div
						data-header={node.data.label}
						class="flex h-6 shrink-0 items-center gap-2 border-b border-medium bg-light px-4 text-xs"
					>
						<button
							type="button"
							aria-label="Menu {node.data.label}"
							class="size-4 border border-medium"
						>
							+
						</button>
						{node.data.label}
						{#if !state.isFloating}
							<Panes.MoveTrigger
								aria-label="Move {node.data.label}"
								class="size-4 border border-medium"
							>
								::
							</Panes.MoveTrigger>
						{:else if floatingMoveTarget}
							<Panes.MoveTrigger
								target={floatingMoveTarget}
								aria-label="Move {node.data.label}"
								class="size-4 border border-medium"
							>
								::
							</Panes.MoveTrigger>
						{/if}
					</div>
				</Panes.DragTrigger>
			</section>
		{/snippet}
	</Panes>
</div>
