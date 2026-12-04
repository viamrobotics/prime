<!--
@component
A layout of resizable, rearrangeable panes. `layout` is a tree that this package owns. A `split` divides its area between two children, a `pane` is a leaf that holds your `data`, a `stack` shows one of several panes behind tabs, and a `float` draws windows over a base layout. Every resize and rearrangement is assigned to `layout`, so bind it, or pass a getter and a setter to persist each change or veto it.

The `pane` snippet renders one pane, and the library never reads its content. Place [`Panes.DragTrigger`](./DragTrigger.svelte) and [`Panes.MoveTrigger`](./MoveTrigger.svelte) in it so the pane can be rearranged with a pointer or without one, and [`Panes.TabList`](./TabList.svelte) and [`Panes.PaneBody`](./PaneBody.svelte) so it can stack with other panes.

The root has no default size, display, or styling. Size it with a `class`, or it collapses to nothing. Every other attribute of a `div` passes through to it.
-->
<script lang="ts" generics="TData">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { FloatEntry, LayoutNode, PaneNode } from '../layout.ts';
	import type { DragPreview } from './drag-preview.ts';
	import type { PaneState } from './pane-state.ts';

	import { DEFAULT_FLOAT_MIN_SIZE } from '../FloatPanes/float-geometry.ts';

	import DragGhost from './DragGhost.svelte';
	import PanesNode from './PanesNode.svelte';
	import { isInSameRoot, markAsRoot } from './root-scope.ts';
	import { providePanes } from './usePanes.svelte.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/**
		 * Whether panes can be rearranged, by dragging from a `Panes.DragTrigger` or by activating a
		 * `Panes.MoveTrigger` to pick a destination. Every rearrangement is assigned to `layout`, so a
		 * function binding can reject it. Resizing is unaffected.
		 */
		reorderable?: boolean;

		/**
		 * Whether the inactive panes of a stack stay mounted, hidden and `inert`, so their state, such as
		 * a video stream or a scroll position, survives switching tabs. By default only the active pane
		 * of a stack is mounted.
		 */
		keepInactiveMounted?: boolean;

		/** The layout tree. Bind it to receive resizes. `undefined` renders `empty`. */
		layout?: LayoutNode<TData> | undefined;

		/**
		 * Renders one pane's content. Place `Panes.DragTrigger` and `Panes.MoveTrigger` inside it
		 * so the pane can be dragged, and moved without dragging. The second argument is the pane's
		 * reactive `PaneState`.
		 */
		pane: Snippet<[PaneNode<TData>, PaneState]>;

		/** Renders when `layout` is `undefined`. */
		empty?: Snippet;

		/**
		 * Renders the content of the ghost that follows the pointer during a drag. The library positions
		 * the ghost above the page, hides it from assistive technology, and makes it `inert`, so keep the
		 * snippet free of controls. Defaults to the dragged pane's label, or a stack's labels joined.
		 */
		dragPreview?: Snippet<[DragPreview<TData>]>;

		/**
		 * Names a pane for assistive technology: the destinations that appear while a pane is being
		 * moved without dragging, and the announcements made as it moves. Defaults to the pane's `id`.
		 *
		 * @default (pane) => pane.id
		 */
		paneLabel?: (pane: PaneNode<TData>) => string;

		/**
		 * The smallest a floating window can be, in pixels, per window. A window resizes no smaller, and
		 * is drawn no smaller, unless the float's box is itself smaller. Defaults to 160 by 120.
		 *
		 * @default () => ({ width: 160, height: 120 })
		 */
		floatMinSize?: (entry: FloatEntry<TData>) => { width: number; height: number };

		/**
		 * The smallest a pane can be inside a split, in pixels, per pane. A splitter panel resizes no
		 * smaller than its subtree needs along the split: the sum of its panes' sizes across splits in
		 * that direction, and the largest across the others or a stack. Without it, every panel keeps a
		 * minimum of 2.5rem.
		 */
		paneMinSize?: (pane: PaneNode<TData>) => { width: number; height: number };
	}

	let {
		reorderable = true,
		keepInactiveMounted = false,
		layout = $bindable(),
		pane,
		empty,
		dragPreview,
		paneLabel = (labeled) => labeled.id,
		floatMinSize = () => DEFAULT_FLOAT_MIN_SIZE,
		paneMinSize,
		onkeydown,
		onfocusout,
		onpointerdown,
		...rest
	}: Props = $props();

	const idPrefix = $props.id();
	let isPressingInside = false;

	const context = providePanes<TData>({
		idPrefix,
		pane: () => pane,
		empty: () => empty,
		floatMinSize: () => floatMinSize,
		paneMinSize: () => paneMinSize,
		reorderable: () => reorderable,
		keepInactiveMounted: () => keepInactiveMounted,
		paneLabel: () => paneLabel,
		layout: { get: () => layout, set: (next) => (layout = next) }
	});

	const isMoving = $derived(context.move.id !== undefined);

	function onrootkeydown(event: KeyboardEvent & { currentTarget: HTMLDivElement }) {
		onkeydown?.(event);
		if (event.key === 'Escape' && isInSameRoot(event.target, event.currentTarget)) {
			context.move.cancel();
		}
	}

	function onrootpointerdown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		onpointerdown?.(event);
		if (isInSameRoot(event.target, event.currentTarget)) isPressingInside = true;
	}

	function onrootfocusout(event: FocusEvent & { currentTarget: HTMLDivElement }) {
		onfocusout?.(event);
		if (!isInSameRoot(event.target, event.currentTarget)) return;
		const next = event.relatedTarget;
		if (next instanceof Node && isInSameRoot(next, event.currentTarget)) return;
		// Safari and Firefox on macOS leave focus on nothing when a button is pressed, which is not leaving the view.
		if (next === null && isPressingInside) return;
		if (next !== null || !(event.target instanceof Node)) {
			context.move.abandon();
			return;
		}

		// Removing the focused element, such as a menu item that starts the move, also reports focus going nowhere. Whether the element is still in the page tells the two apart.
		const lost = event.target;
		queueMicrotask(() => {
			if (lost.isConnected) {
				context.move.abandon();
			} else {
				void context.move.focusPane();
			}
		});
	}
</script>

<svelte:window
	onpointerup={() => (isPressingInside = false)}
	onpointercancel={() => (isPressingInside = false)}
/>

<div
	{...rest}
	data-move-mode={isMoving ? '' : undefined}
	data-dragging={context.drag.isDock ? '' : undefined}
	onkeydown={onrootkeydown}
	onfocusout={onrootfocusout}
	onpointerdown={onrootpointerdown}
	{@attach markAsRoot}
>
	{#if layout}
		<PanesNode node={layout} />
	{:else}
		{@render empty?.()}
	{/if}
	{#if context.drag.preview && context.drag.point}
		<DragGhost point={context.drag.point} preview={context.drag.preview} {dragPreview} />
	{/if}
	<div class="sr-only" role="status">{context.move.announcement}</div>
</div>
