<script lang="ts" generics="TData">
	import { BROWSER } from 'esm-env';
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';

	import type { PaneNode } from '../layout.ts';

	import PaneFrame from './PaneFrame.svelte';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		node: PaneNode<TData>;
	}

	const { node, ...rest }: Props = $props();

	const context = usePanes();

	// The parent keys a slot by its pane's id, so the slot never needs to move to another pane.
	const attachSlot: Attachment<HTMLDivElement> = (slot) =>
		untrack(() => context.hosts.attachSlot(node.id, slot));
</script>

<div {...rest} class="relative size-full min-h-0 min-w-0" {@attach attachSlot}>
	<!-- The server has no root to move panes from, so it renders each in place. In the browser the root's own frame moves in. -->
	{#if !BROWSER}
		<PaneFrame {node} />
	{/if}
</div>
