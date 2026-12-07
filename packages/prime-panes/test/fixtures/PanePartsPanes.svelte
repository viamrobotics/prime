<script lang="ts">
	import '../tailwind.css';

	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';

	import { layoutRoot } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { LayoutNode } from '../../src/lib/layout.ts';
	import type { DragPreview } from '../../src/lib/Panes/drag-preview.ts';
	import { ignoreDrag } from '../../src/lib/Panes/ignore-drag.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';
	import MenuPane from './MenuPane.svelte';
	import RemovableDragHeader from './RemovableDragHeader.svelte';

	interface Props {
		variant: 'header' | 'drag-only' | 'div-move' | 'menu' | 'removable';
		reorderable?: boolean;
		moveTag?: 'div' | 'a';
		moveRole?: string;
		dragPreview?: Snippet<[DragPreview<PaneData>]>;
		oncontrolclick?: (name: string) => void;
	}

	const {
		variant,
		reorderable,
		moveTag = 'div',
		moveRole,
		dragPreview,
		oncontrolclick
	}: Props = $props();

	let layout = $state<LayoutNode<PaneData> | undefined>(structuredClone(layoutRoot));

	export function readLayout() {
		return $state.snapshot(layout);
	}

	function reportClicks(name: string): Attachment<HTMLElement> {
		return (element) =>
			on(element, 'click', (event) => {
				event.preventDefault();
				oncontrolclick?.(name);
			});
	}
</script>

<div style="width: 800px; height: 600px">
	<Panes
		bind:layout
		class="size-full"
		{reorderable}
		{dragPreview}
		paneLabel={(node) => node.data.label}
	>
		{#snippet pane(node)}
			{@const label = node.data.label}
			{#if variant === 'header'}
				<Panes.DragTrigger>
					<header
						class="absolute top-0 left-0 z-10 flex flex-wrap items-center gap-1 bg-light p-1"
						data-header={label}
					>
						<span>{label}</span>
						<button type="button" {@attach reportClicks('button')}>Remove</button>
						<a href="#unused" {@attach reportClicks('a')}>Docs</a>
						<select aria-label="Size for {label}" {@attach reportClicks('select')}>
							<option>Small</option>
							<option>Large</option>
						</select>
						<div tabindex="0" role="button" {@attach reportClicks('role-button')}>Pin</div>
						<input aria-label="Note for {label}" {@attach reportClicks('input')} />
						<textarea
							aria-label="Description of {label}"
							{@attach reportClicks('textarea')}
						></textarea>
						<div
							aria-label="Caption of {label}"
							tabindex="0"
							contenteditable="true"
							role="textbox"
							{@attach reportClicks('contenteditable')}
						>
							Caption
						</div>
						<canvas
							aria-label="Plot of {label}"
							width="40"
							height="16"
							{@attach ignoreDrag}
						></canvas>
						<Panes.MoveTrigger aria-label="Move {label}">Move</Panes.MoveTrigger>
					</header>
				</Panes.DragTrigger>
			{:else if variant === 'drag-only'}
				<Panes.DragTrigger>
					<header class="absolute top-0 left-0 z-10 bg-light p-1" data-header={label}>
						<span>{label}</span>
					</header>
				</Panes.DragTrigger>
			{:else if variant === 'div-move'}
				<Panes.MoveTrigger aria-label="Move {label}">
					{#snippet child({ props })}
						<svelte:element
							this={moveTag}
							class="absolute top-2 left-2 z-10"
							tabindex="0"
							href={moveTag === 'a' ? '#unused' : undefined}
							role={moveRole}
							{...props}
						>
							Move {label}
						</svelte:element>
					{/snippet}
				</Panes.MoveTrigger>
			{:else if variant === 'removable'}
				<RemovableDragHeader {label} />
			{:else}
				<MenuPane {label} />
			{/if}
			<section aria-label={label} class="size-full" data-pane-id={node.id}>
				{label}
			</section>
		{/snippet}
	</Panes>
</div>
