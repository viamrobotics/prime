<script lang="ts">
	import '../tailwind.css';

	import { createFloatLayout } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { FloatEntry, LayoutNode } from '../../src/lib/layout.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';
	import { removeFloat } from '../../src/lib/FloatPanes/float-tree.ts';

	interface Props {
		initial?: LayoutNode<PaneData> | undefined;
		withEmpty?: boolean;
		handles?: boolean;
		usesPackageMinSize?: boolean;
		vetoesWrites?: boolean;
		withFields?: boolean;
		floatMinSize?: (entry: FloatEntry<PaneData>) => { width: number; height: number };
	}

	const SMALL_MIN_SIZE = { width: 40, height: 30 };

	const {
		initial = createFloatLayout(),
		withEmpty = false,
		handles = false,
		usesPackageMinSize = false,
		vetoesWrites = false,
		withFields = false,
		floatMinSize = () => SMALL_MIN_SIZE
	}: Props = $props();

	let layout = $derived<LayoutNode<PaneData> | undefined>(initial);
	let writes = $state(0);

	export function readLayout() {
		return layout;
	}

	export function addWindow() {
		const float = layout;
		if (float?.type !== 'float') return;
		layout = {
			...float,
			floats: [
				...float.floats,
				{
					id: 'entry-c',
					rect: { x: 300, y: 300, width: 100, height: 80 },
					content: { type: 'pane', id: 'float-pane-c', data: { label: 'float-pane-c' } }
				}
			]
		};
	}

	export function readWrites() {
		return writes;
	}
</script>

<div style="width: 800px; height: 600px" data-testid="frame">
	<Panes
		bind:layout={
			() => layout,
			(next) => {
				writes += 1;
				if (vetoesWrites) return;
				layout = next;
			}
		}
		class="size-full"
		paneLabel={(node) => node.data.label}
		floatMinSize={usesPackageMinSize ? undefined : floatMinSize}
	>
		{#snippet pane(node, state)}
			{#if handles}
				<Panes.DragTrigger>
					<Panes.MoveTrigger
						aria-label="Move {node.data.label}"
						class="absolute top-2 left-2 size-6 border border-medium"
					>
						::
					</Panes.MoveTrigger>
				</Panes.DragTrigger>
			{/if}
			<section
				aria-label={node.data.label}
				class="size-full"
				data-pane-id={node.id}
				data-is-floating={state.isFloating}
			>
				{node.data.label}
				{#if withFields}
					<input
						aria-label="Notes for {node.data.label}"
						class="border border-medium"
						type="text"
					/>
				{/if}
				{#if state.floatEntryId !== undefined}
					{@const entryId = state.floatEntryId}
					<button
						aria-label="Close {node.data.label}"
						class="absolute right-4 bottom-4 size-4 overflow-hidden"
						type="button"
						onclick={() => (layout = removeFloat(layout, entryId))}
					>
						x
					</button>
				{/if}
			</section>
		{/snippet}
		{#snippet empty()}
			{#if withEmpty}<p data-testid="empty">Nothing here</p>{/if}
		{/snippet}
	</Panes>
</div>
