<script lang="ts" module>
	let disconnects: Record<string, number> = {};

	// A defined `connectedMoveCallback` makes `moveBefore` skip `disconnectedCallback`, so a count here is a pane leaving the page. The server has no `HTMLElement`.
	const ConnectionProbe =
		typeof HTMLElement === 'undefined'
			? undefined
			: class extends HTMLElement {
					connectedMoveCallback() {}

					disconnectedCallback() {
						const paneId = this.dataset.paneId ?? '';
						disconnects[paneId] = (disconnects[paneId] ?? 0) + 1;
					}
				};

	if (ConnectionProbe && !customElements.get('connection-probe')) {
		customElements.define('connection-probe', ConnectionProbe);
	}
</script>

<script lang="ts">
	import '../tailwind.css';

	import { flushSync } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	import { layoutRoot } from '../layouts.ts';
	import type { PaneData } from '../layouts.ts';
	import type { LayoutNode } from '../../src/lib/layout.ts';
	import { Panes } from '../../src/lib/Panes/panes.ts';

	let layout = $state<LayoutNode<PaneData> | undefined>(structuredClone(layoutRoot));

	const mounts: Record<string, number> = {};
	disconnects = {};

	// Reads the id from the element, since a fresh `node` object each update would rerun an attachment that closed over it.
	const countMount: Attachment<HTMLElement> = (element) => {
		const paneId = element.dataset.paneId ?? '';
		mounts[paneId] = (mounts[paneId] ?? 0) + 1;
	};

	export function apply(
		transform: (root: LayoutNode<PaneData> | undefined) => LayoutNode<PaneData> | undefined
	) {
		layout = transform($state.snapshot(layout) as LayoutNode<PaneData> | undefined);
		flushSync();
	}

	export function readMounts() {
		return { ...mounts };
	}

	export function readDisconnects() {
		return { ...disconnects };
	}
</script>

<div style="width: 800px; height: 600px">
	<Panes bind:layout class="size-full" paneLabel={(node) => node.data.label}>
		{#snippet pane(node)}
			<section
				aria-label={node.data.label}
				class="flex size-full flex-col"
				data-pane-id={node.id}
				{@attach countMount}
			>
				<connection-probe data-pane-id={node.id}></connection-probe>
				<input aria-label="Note for {node.data.label}" />
				<div class="min-h-0 flex-1 overflow-auto" data-scroller={node.id}>
					<div style="height: 2000px">{node.data.label}</div>
				</div>
			</section>
		{/snippet}
	</Panes>
</div>
