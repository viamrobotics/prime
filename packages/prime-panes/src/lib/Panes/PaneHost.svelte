<script lang="ts" generics="TData">
	import type { PaneNode } from '../layout.ts';

	import PaneFrame from './PaneFrame.svelte';
	import { placeNode } from './place-node.ts';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props {
		node: PaneNode<TData>;
	}

	const { node }: Props = $props();

	const context = usePanes();

	let cell = $state<HTMLElement>();
	let frame = $state<HTMLElement>();
	let placedKey: string | undefined;

	const slotKey = $derived(context.locations.get(node.id)?.slotKey);

	$effect(() => {
		const key = slotKey;
		const slot = context.hosts.findSlot(node.id);
		if (!frame || !slot) return;

		placeNode(slot, frame);
		placedKey = key;
	});

	$effect(() => {
		if (!frame || !cell) return;
		const parked = { frame, cell };
		return context.hosts.registerHost(node.id, {
			placedKey: () => placedKey,
			park: () => {
				// A parked pane keeps its slot's size, so a layout read before it returns clamps no scroll offset.
				const { width, height } = parked.frame.getBoundingClientRect();
				parked.cell.style.width = `${width}px`;
				parked.cell.style.height = `${height}px`;
				placedKey = undefined;
				placeNode(parked.cell, parked.frame);
			}
		});
	});

	// The frame leaves the cell for its slot, so destroying the cell would leave the frame behind.
	$effect(() => {
		const placed = frame;
		return () => placed?.remove();
	});
</script>

<div bind:this={cell} class="absolute">
	<PaneFrame {node} bind:element={frame} />
</div>
