<script lang="ts" generics="TData">
	import * as splitter from '@zag-js/splitter';
	import { normalizeProps, useMachine } from '@zag-js/svelte';

	import type { LayoutNode, SplitNode } from '../layout.ts';
	import PanesNode from '../Panes/PanesNode.svelte';
	import { usePanes } from '../Panes/usePanes.svelte.ts';

	import { setSplitRatio } from './set-split-ratio.ts';
	import {
		FIRST,
		MIN_RATIO_CHANGE,
		ORIENTATION_BY_DIRECTION,
		PANEL_MIN_SIZE,
		PERCENT,
		RESIZE_HANDLE_LABEL,
		RESIZE_TRIGGER_ID,
		SECOND,
		TRIGGER_CLASSES_BY_ORIENTATION
	} from './split-panes.ts';
	import { computeSubtreeMinSize } from './subtree-min-size.ts';

	interface Props {
		node: SplitNode<TData>;
	}

	const props: Props = $props();

	// zag reads the machine's props once more after the layout destroys this split, when the parent's getters already resolve against the new tree.
	let lastNode: SplitNode<TData>;
	const node = $derived((lastNode = props.node ?? lastNode));

	const context = usePanes();

	const orientation = $derived(ORIENTATION_BY_DIRECTION[node.direction]);
	const sizes = $derived([node.ratio * PERCENT, (1 - node.ratio) * PERCENT]);

	const service = useMachine(splitter.machine, () => ({
		id: `${context.idPrefix}-${node.id}`,
		orientation,
		panels: [
			{ id: FIRST, minSize: formatMinSize(node.first) },
			{ id: SECOND, minSize: formatMinSize(node.second) }
		],
		// A controlled `size` would stop the panels following the pointer mid-drag, and `defaultSize` still re-syncs them when it changes.
		defaultSize: sizes,
		onResizeEnd: () => {
			// The details zag passes can hold sizes from an earlier resize, such as after a layout change from outside.
			const [firstSize] = api.getSizes();
			const next = firstSize / PERCENT;
			if (Math.abs(next - node.ratio) < MIN_RATIO_CHANGE) {
				return;
			}

			const accepted = context.update((root) => setSplitRatio(root, node.id, next));
			if (!accepted) {
				api.setSizes(sizes);
			}
		}
	}));

	const api = $derived(splitter.connect(service, normalizeProps));

	// The trigger separates the panes, so its own orientation runs across the split's.
	const separatorOrientation = $derived(orientation === 'horizontal' ? 'vertical' : 'horizontal');

	// Without `paneMinSize`, every panel keeps the default minimum.
	function formatMinSize(child: LayoutNode<TData>) {
		const { paneMinSize } = context;
		return paneMinSize
			? `${computeSubtreeMinSize(child, node.direction, paneMinSize)}px`
			: PANEL_MIN_SIZE;
	}
</script>

<div {...api.getRootProps()} class="isolate">
	<div {...api.getPanelProps({ id: FIRST })}>
		<PanesNode node={node.first} />
	</div>
	<div
		{...api.getResizeTriggerProps({ id: RESIZE_TRIGGER_ID })}
		aria-label={RESIZE_HANDLE_LABEL}
		class={[
			'relative z-10 focus-ring after:absolute after:bg-gray-6 after:opacity-0 hover:after:opacity-100 data-dragging:after:opacity-100',
			TRIGGER_CLASSES_BY_ORIENTATION[orientation]
		]}
		inert={context.move.id !== undefined}
		aria-orientation={separatorOrientation}
	></div>
	<div {...api.getPanelProps({ id: SECOND })}>
		<PanesNode node={node.second} />
	</div>
</div>
