<script lang="ts" generics="TData">
	import type { StackNode } from '../layout.ts';

	import { orderByFirstSeen } from './first-seen-order.ts';
	import PaneSlot from './PaneSlot.svelte';
	import { findShownPaneId } from './shown-pane.ts';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props {
		node: StackNode<TData>;
	}

	const { node }: Props = $props();

	const context = usePanes();

	let seenIds: string[] = [];

	// Reordering tabs leaves the slots in place, since moving one would take its pane out of the page.
	const mountedPanes = $derived.by(() => {
		const byId = new Map(node.panes.map((pane) => [pane.id, pane]));
		const mountedIds = node.panes
			.filter((pane) => {
				const location = context.locations.get(pane.id);
				return location !== undefined && context.isMounted(location);
			})
			.map((pane) => pane.id);

		seenIds = orderByFirstSeen(seenIds, mountedIds);
		return seenIds.map((id) => byId.get(id)!);
	});

	const shownId = $derived(findShownPaneId(node));
</script>

<div class="relative size-full min-h-0 min-w-0">
	{#each mountedPanes as pane (pane.id)}
		{@const isActive = pane.id === shownId}
		<PaneSlot node={pane} hidden={!isActive} inert={!isActive} data-stack-pane={pane.id} />
	{/each}
</div>
