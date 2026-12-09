<script lang="ts" generics="TData">
	import { BROWSER } from 'esm-env';
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';

	import type { PaneNode } from '../layout.ts';

	import PaneFrame from './PaneFrame.svelte';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'hidden'> {
		node: PaneNode<TData>;
		/** Hides an inactive tab of a stack, out of the stack's flow. */
		isHidden?: boolean;
	}

	const { node, isHidden = false, ...rest }: Props = $props();

	const context = usePanes();

	// The parent keys a slot by its pane's id, so the slot never needs to move to another pane.
	const attachSlot: Attachment<HTMLDivElement> = (slot) =>
		untrack(() => context.hosts.attachSlot(node.id, slot));
</script>

<!-- `content-visibility` hides a tab like `display: none` but keeps its rendering state, so its scroll offsets survive a move. -->
<div
	{...rest}
	class={['size-full min-h-0 min-w-0', isHidden ? 'absolute inset-0' : 'relative']}
	style:content-visibility={isHidden ? 'hidden' : undefined}
	inert={isHidden || undefined}
	{@attach attachSlot}
>
	<!-- The server has no root to move panes from, so it renders each in place. In the browser the root's own frame moves in. -->
	{#if !BROWSER}
		<PaneFrame {node} />
	{/if}
</div>
