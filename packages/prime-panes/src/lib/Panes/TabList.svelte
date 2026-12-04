<!--
@component
Renders the tabs of the stack that its pane belongs to. Place it in the `pane` snippet of [`Panes`](./Panes.svelte), usually in the header. It renders in every pane, so every pane can include it. An unstacked pane still carries the container, which holds a [`Panes.TabListDropRegion`](./TabListDropRegion.svelte), but the `tablist` role and the tabs appear only when the pane is stacked.

Give the list a name with `aria-label` or `aria-labelledby`, which the type requires, since a screen reader announces it on entry. The list wears the `file-tabs` class and each tab `file-tab`, both from `@viamrobotics/tailwind-config`, and the shown tab carries `aria-selected` for styling. Each tab shows the pane's label from `paneLabel`, or the content of the `tab` snippet. The tabs follow the WAI-ARIA tabs pattern with automatic selection. The list has the `tablist` role and each tab the `tab` role. A tab panel is opt-in through [`Panes.PaneBody`](./PaneBody.svelte). A tab drags its own pane, and the empty area of the list drags the whole stack.

`Panes.TabList` cannot infer `TData`, so an unannotated `tab` snippet receives `PaneNode<unknown>`. Annotate the parameter.

```svelte
{#snippet tab(item: PaneNode<PaneData>)}
	{item.data.label}
{/snippet}

<Panes.TabList {tab} aria-label="Stacked panes" />
```
-->
<script lang="ts" generics="TData">
	import { untrack } from 'svelte';
	import type { Snippet } from 'svelte';
	import { flip } from 'svelte/animate';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { PaneNode } from '../layout.ts';

	import type { AccessibleName } from './accessible-name.ts';
	import { claimPresses } from './classify-press.ts';
	import type { DragSource } from './drag-source.ts';
	import { PREVIEW_ATTRIBUTES } from './tab-list.ts';
	import type { TabInsertion, TabSlot } from './tab-list.ts';
	import { findReorderStep, findTargetIndex, REORDER_SHORTCUTS } from './tab-list-keys.ts';
	import { usePane } from './usePane.svelte.ts';
	import { usePanes } from './usePanes.svelte.ts';
	import { watchDragPress } from './watch-drag-press.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
		/** One tab's content. Defaults to the pane's label from `paneLabel`. */
		tab?: Snippet<[PaneNode<TData>]>;

		/**
		 * Content after the tabs. Place `Panes.TabListDropRegion` here, since a drop stacks onto a
		 * pane only over one. The container renders in every pane, so an unstacked pane has its region
		 * too. Only a stacked pane renders the tabs and the `tablist` role.
		 */
		children?: Snippet;
	}

	const {
		tab,
		children,
		class: className,
		onkeydown,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		...rest
	}: Props & AccessibleName = $props();

	const context = usePanes();
	const pane = usePane();

	const stack = $derived(pane.stack);
	const dragInsertion = $derived.by((): TabInsertion | undefined => {
		const { over: dragOver, preview: dragPreview } = context.drag;
		if (dragOver?.paneId !== pane.paneId || dragOver.target.region !== 'stack') return undefined;
		return dragPreview && { index: dragOver.target.index ?? Infinity, panes: dragPreview.panes };
	});

	const insertion = $derived(dragInsertion ?? pane.moveInsertion);
	const liftedId = $derived(
		context.drag.source?.type === 'pane' ? context.drag.source.id : insertion?.liftedId
	);

	const slots = $derived.by(() => {
		const tabs = (stack?.panes ?? [])
			.filter((stacked) => stacked.id !== liftedId)
			.map((stacked): TabSlot => ({ key: `tab-${stacked.id}`, pane: stacked, isPreview: false }));

		if (insertion === undefined) return tabs;

		const previews = insertion.panes.map(
			(dragged): TabSlot => ({ key: `preview-${dragged.id}`, pane: dragged, isPreview: true })
		);

		return tabs.toSpliced(insertion.index, 0, ...previews);
	});

	const joinPane: Attachment<HTMLElement> = (tabList) => {
		const unregister = untrack(() => pane.registerTabList(tabList));
		const stopWatchingPresses = watchDragPress(tabList, pane, resolveSource);

		return () => {
			stopWatchingPresses();
			unregister();
		};
	};

	// Svelte drives the shift itself, so a CSS media query would not stop it.
	function buildFlipParams() {
		return prefersReducedMotion.current ? { duration: 0 } : {};
	}

	function resolveSource(event: PointerEvent): DragSource {
		const tab =
			event.target instanceof Element
				? event.target.closest<HTMLElement>('[data-tab-pane-id]')
				: null;
		const tabPaneId = tab?.dataset.tabPaneId;
		if (tabPaneId === undefined) return pane.buildSource('stack');
		return { type: 'pane', id: tabPaneId };
	}

	function buildTabAttributes(stacked: PaneNode<unknown>, activeId: string): HTMLButtonAttributes {
		const isActive = stacked.id === activeId;
		return {
			type: 'button',
			role: 'tab',
			id: pane.formatTabId(stacked.id),
			'data-tab-pane-id': stacked.id,
			'aria-selected': isActive,
			'aria-controls': context.registry.hasPanel(stacked.id)
				? pane.formatPanelId(stacked.id)
				: undefined,
			tabindex: isActive ? 0 : -1,
			'aria-keyshortcuts': context.reorderable ? REORDER_SHORTCUTS : undefined,
			class: 'file-tab',
			onclick: () => pane.select(stacked.id)
		};
	}

	function moveTab(event: KeyboardEvent, panes: PaneNode<unknown>[], from: number, to: number) {
		if (!context.reorderable || to < 0 || to >= panes.length) return;

		event.preventDefault();
		pane.reorder(panes[from].id, to);
	}

	function ontablistkeydown(
		event: KeyboardEvent & { currentTarget: HTMLDivElement },
		panes: PaneNode<unknown>[]
	) {
		onkeydown?.(event);
		if (event.defaultPrevented) return;

		const focusedIndex = panes.findIndex((candidate) => candidate.id === readFocusedTabId(event));
		if (focusedIndex === -1) return;

		const reorderStep = findReorderStep(event);
		if (reorderStep !== undefined) {
			moveTab(event, panes, focusedIndex, focusedIndex + reorderStep);
			return;
		}

		if (event.ctrlKey || event.altKey || event.metaKey) return;

		const targetIndex = findTargetIndex(event.key, focusedIndex, panes.length);
		if (targetIndex === undefined) return;

		event.preventDefault();
		pane.select(panes[targetIndex].id);
	}

	function readFocusedTabId(event: KeyboardEvent) {
		return event.target instanceof HTMLElement ? event.target.dataset.tabPaneId : undefined;
	}
</script>

{#snippet tabContent(stacked: PaneNode<TData>)}
	{#if tab}
		{@render tab(stacked)}
	{:else}
		{context.resolvePaneLabel(stacked.id)}
	{/if}
{/snippet}

<div
	{...rest}
	role={stack ? 'tablist' : undefined}
	aria-label={stack ? ariaLabel : undefined}
	aria-labelledby={stack ? ariaLabelledby : undefined}
	class={['file-tabs', className, context.reorderable && 'touch-none']}
	onkeydown={(event) => ontablistkeydown(event, stack?.panes ?? [])}
	{@attach claimPresses}
	{@attach joinPane}
>
	{#if stack}
		{#each slots as slot (slot.key)}
			<svelte:element
				this={slot.isPreview ? 'span' : 'button'}
				{...slot.isPreview ? PREVIEW_ATTRIBUTES : buildTabAttributes(slot.pane, stack.activeId)}
				animate:flip={buildFlipParams()}
			>
				{#if slot.isPreview && dragInsertion}
					<!-- The ghost already shows the label during a drag, so the preview keeps only its width. -->
					<span class="invisible">{@render tabContent(slot.pane as PaneNode<TData>)}</span>
				{:else}
					{@render tabContent(slot.pane as PaneNode<TData>)}
				{/if}
			</svelte:element>
		{/each}
	{/if}
	{@render children?.()}
</div>
