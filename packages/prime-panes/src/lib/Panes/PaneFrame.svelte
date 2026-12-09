<script lang="ts" generics="TData">
	import { onMount, tick, untrack } from 'svelte';

	import {
		computeDragRegion,
		computeInsertionIndex,
		computeStackSide,
		containsPoint
	} from '../drop-region.ts';
	import type { DropRect } from '../drop-region.ts';
	import type { PaneNode } from '../layout.ts';
	import { reorderPane, selectPane } from '../tree.ts';

	import { findArrowEdge } from './arrow-regions.ts';
	import { createAttachedElements } from './attached-elements.ts';
	import type { DragPoint } from './drag.svelte.ts';
	import type { DragSource } from './drag-source.ts';
	import { INDICATOR_CLASSES_BY_REGION } from './indicator-geometry.ts';
	import { formatFloatName, formatMovingNotice, formatReorderedMessage } from './move-wording.ts';
	import MoveTarget from './MoveTarget.svelte';
	import { isInKeyControl, LAYER_SWITCH_KEY } from './pane-frame.ts';
	import type { PaneState } from './pane-state.ts';
	import { isInSameRoot } from './root-scope.ts';
	import type { TabInsertion } from './tab-list.ts';
	import { providePane } from './usePane.ts';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props {
		node: PaneNode<TData>;
		/** The frame's root element, which a client render moves into the pane's slot. */
		element?: HTMLElement;
	}

	let { node, element = $bindable() }: Props = $props();

	const context = usePanes();

	const location = $derived(context.locations.get(node.id));
	const stack = $derived(location?.stack);
	const floatEntryId = $derived(location?.floatEntryId);

	const moveTriggers = createAttachedElements();
	const tabLists = createAttachedElements();
	const dropRegions = createAttachedElements();
	const bodies = createAttachedElements();
	let moveTriggerElements: HTMLElement[] = [];

	let dropRegionCount = $state(0);
	let tabListCount = $state(0);
	let moveInsertion = $state.raw<TabInsertion>();
	let wrapper = $state<HTMLElement>();

	const isShown = $derived(stack === undefined || stack.activeId === node.id);
	const isMoving = $derived.by(() => {
		const source = context.move.source;
		if (source === undefined || !isShown) return false;
		switch (source.type) {
			case 'stack':
				return source.id === stack?.id;
			case 'pane':
				return source.id === node.id;
			default:
				return source satisfies never;
		}
	});

	const movingNoticeText = $derived(
		isMoving && context.move.label !== undefined
			? formatMovingNotice(context.move.label)
			: undefined
	);

	const destination = $derived(
		context.move.findDestination(node, stack, {
			hasStackRegion: dropRegionCount > 0,
			hasTabList: tabListCount > 0
		})
	);

	const dragPress = $derived(
		context.drag.press?.paneId === node.id ? context.drag.press : undefined
	);

	const isDragArmed = $derived(dragPress?.phase === 'armed');
	const dragOver = $derived(context.drag.over?.paneId === node.id ? context.drag.over : undefined);
	// A stacked pane previews the drop as a tab in its strip, and a tint over the region would only hide the tab labels.
	const showsPreviewTab = $derived(dragOver?.target.region === 'stack' && stack !== undefined);
	const dropIndicatorStyle = $derived(
		dragOver?.target.region === 'stack' ? formatCurrentStackZoneStyle() : undefined
	);

	const paneState: PaneState = {
		get isStacked() {
			return stack !== undefined;
		},
		get isMoving() {
			return isMoving;
		},
		get isDragArmed() {
			return isDragArmed;
		},
		get isHidden() {
			return !isShown;
		},
		get isFloating() {
			return floatEntryId !== undefined;
		},
		get floatEntryId() {
			return floatEntryId;
		}
	};

	providePane({
		paneId: () => node.id,
		stack: () => stack,
		moveInsertion: () => moveInsertion,
		isDragArmed: () => isDragArmed,
		hasTabList: () => tabListCount > 0,
		isMoving: (source) => context.move.isMoving(source, node.id),
		buildSource,
		holdDrag: (source) => context.drag.hold(node.id, source),
		armDrag: (source) => context.drag.arm(node.id, source),
		disarmDrag: context.drag.disarm,
		startDrag: context.drag.start,
		moveDrag: context.drag.move,
		finishDrag: context.drag.finish,
		cancelDrag: context.drag.cancel,
		setDragShift: context.drag.setShift,
		toggleMove,
		registerMoveTrigger: (trigger, target) => {
			const detach = moveTriggers.attach(trigger);
			moveTriggerElements = [...moveTriggerElements, trigger];
			context.registry.recordMoveTrigger(node.id, target);
			return () => {
				detach();
				moveTriggerElements = moveTriggerElements.filter((element) => element !== trigger);
			};
		},
		registerTabList: (tabList) => {
			const detach = tabLists.attach(tabList);
			tabListCount += 1;
			return () => {
				detach();
				tabListCount -= 1;
			};
		},
		registerDropRegion: (region) => {
			const detach = dropRegions.attach(region);
			dropRegionCount += 1;
			return () => {
				detach();
				dropRegionCount -= 1;
			};
		},
		registerBody: bodies.attach,
		registerPanel: () => context.registry.registerPanel(node.id),
		formatTabId: (paneId) => formatOwnedTabId(node.id, paneId),
		formatPanelId,
		select,
		reorder
	});

	// The layer changes when the pane moves into or out of a window, so the pane registers again.
	$effect(() => {
		const layer = floatEntryId;
		return untrack(() =>
			context.registry.registerPane(node.id, {
				layer,
				focus: () => (moveTriggers.latest ?? wrapper)?.focus(),
				focusWrapper: () => wrapper?.focus(),
				bounds: () => wrapper?.getBoundingClientRect(),
				rootBounds: measureRootBounds,
				element: () => wrapper,
				firstMoveRegion: () => destination?.regions[0]
			})
		);
	});

	onMount(() => wrapper && context.registry.registerDropSurface(node.id, wrapper, findDropTarget));

	function formatOwnedTabId(ownerId: string, paneId: string) {
		return `${context.idPrefix}-tab-${ownerId}-${paneId}`;
	}

	function formatPanelId(paneId: string) {
		return `${context.idPrefix}-panel-${paneId}`;
	}

	function toggleMove(source: DragSource) {
		if (context.move.isMoving(source, node.id)) {
			context.move.cancel();
		} else {
			context.move.start(node.id, source);
		}
	}

	function focusTabAfterRender(paneId: string) {
		void tick().then(() => document.getElementById(formatOwnedTabId(paneId, paneId))?.focus());
	}

	function select(paneId: string) {
		context.move.abandon();
		const isAccepted = context.update((root) => selectPane(root, paneId));
		if (!isAccepted) return;
		// Selecting swaps which pane renders, so the tab that held focus may be gone.
		focusTabAfterRender(paneId);
	}

	function reorder(paneId: string, index: number) {
		if (stack === undefined) return;

		context.move.abandon();
		const isAccepted = context.update((root) =>
			selectPane(reorderPane(root, paneId, index), paneId)
		);

		if (!isAccepted) return;

		const position = { position: index + 1, total: stack.panes.length };
		context.move.notify(formatReorderedMessage(context.resolvePaneLabel(paneId), position));
		// Showing the moved pane hides the pane that held focus, or unmounts it.
		focusTabAfterRender(paneId);
	}

	function buildSource(type: DragSource['type']): DragSource {
		switch (type) {
			case 'stack':
				return stack ? { type, id: stack.id } : { type: 'pane', id: node.id };
			case 'pane':
				return { type, id: node.id };
			case 'float':
				return floatEntryId === undefined
					? { type: 'pane', id: node.id }
					: { type, id: floatEntryId };
			default:
				return type satisfies never;
		}
	}

	// The root element is the last ancestor whose parent belongs to another root, or to none.
	function measureRootBounds() {
		let element: Element | null = wrapper ?? null;
		while (element?.parentElement && isInSameRoot(element, element.parentElement)) {
			element = element.parentElement;
		}

		return element?.getBoundingClientRect();
	}

	// The client x that `offsetLeft` counts from for the children of `tabList`.
	function measureOffsetOrigin(tabList: HTMLElement, child: HTMLElement) {
		const { left } = tabList.getBoundingClientRect();
		if (child.offsetParent === tabList) return left + tabList.clientLeft - tabList.scrollLeft;
		return left - tabList.offsetLeft;
	}

	function measureTabRects(tabList: HTMLElement, liftedId: string | undefined): DropRect[] {
		const elements = [
			...tabList.querySelectorAll<HTMLElement>('[data-tab-pane-id], [data-tab-preview]')
		];

		const rects: DropRect[] = [];
		let vacatedWidth = 0;

		elements.forEach((element, position) => {
			const paneId = element.dataset.tabPaneId;
			if (paneId === undefined || paneId === liftedId) {
				const next = elements[position + 1];
				// The preview and the lifted tab leave no room, so the tabs after them count from where they would sit without them.
				if (next) vacatedWidth += next.offsetLeft - element.offsetLeft;
				return;
			}
			// Offsets, not bounding rects, which include the transform of a running shift animation.
			rects.push({
				left: measureOffsetOrigin(tabList, element) + element.offsetLeft - vacatedWidth,
				top: element.offsetTop,
				width: element.offsetWidth,
				height: element.offsetHeight
			});
		});

		return rects;
	}

	function isPointIn(rect: DOMRect | undefined, { clientX, clientY }: DragPoint) {
		return rect !== undefined && containsPoint(rect, clientX, clientY);
	}

	function measureBodyRect() {
		return (bodies.latest ?? wrapper)!.getBoundingClientRect();
	}

	// The x of the pointer maps onto the tabs over them, and over a region along the top or bottom of the pane. A region down a side has no such mapping, so a drop there appends.
	function findTabIndex(point: DragPoint, liftedId: string | undefined) {
		const tabList = tabLists.latest;
		if (!stack || !tabList) return undefined;

		const regionRect = dropRegions.latest?.getBoundingClientRect();
		const regionSide = regionRect && computeStackSide(regionRect, measureBodyRect());
		const isAlongRegion =
			isPointIn(regionRect, point) && (regionSide === 'top' || regionSide === 'bottom');
		if (!isPointIn(tabList.getBoundingClientRect(), point) && !isAlongRegion) return undefined;

		return computeInsertionIndex(point.clientX, measureTabRects(tabList, liftedId));
	}

	function findDropTarget(point: DragPoint) {
		if (wrapper === undefined) return undefined;

		const dragSource = context.drag.source;
		const liftedId = dragSource?.type === 'pane' ? dragSource.id : undefined;
		const isOwnStack = stack?.panes.some((stacked) => stacked.id === liftedId) ?? false;
		const region = computeDragRegion(point.clientX, point.clientY, {
			bodyRect: measureBodyRect(),
			regionRect: dropRegions.latest?.getBoundingClientRect(),
			tabListRect: tabLists.latest?.getBoundingClientRect(),
			isOwnStack
		});

		const index = region === 'stack' ? findTabIndex(point, liftedId) : undefined;
		return context.drag.findTarget(node, stack, region, index);
	}

	function findMoveTabIndex(clientX: number, clientY: number) {
		const movingSource = context.move.source;
		const liftedId = movingSource?.type === 'pane' ? movingSource.id : undefined;
		return findTabIndex({ clientX, clientY }, liftedId);
	}

	// A reorder moves along the pane's own tabs, so its zone is the tab list and not the drop region.
	function measureStackRect() {
		const zone = destination?.insertion?.isReorder ? tabLists.latest : dropRegions.latest;
		return zone?.getBoundingClientRect();
	}

	function onwrapperkeydown(event: KeyboardEvent) {
		const edge = findArrowEdge(event);
		if (!isMoving || edge === undefined || event.defaultPrevented) return;
		if (!isInSameRoot(event.target, event.currentTarget)) return;
		if (isInKeyControl(event.target)) return;

		if (context.move.crossToNeighbor(node.id, edge)) event.preventDefault();
	}

	// Covers the moving pane and its destination controls, so the layer switch and the arrows work from either.
	function onframekeydown(event: KeyboardEvent) {
		crossLayerByKey(event);
		holdArrowKey(event);
	}

	function isMoveKey(event: KeyboardEvent) {
		if (context.move.source === undefined || event.defaultPrevented) return false;
		return isInSameRoot(event.target, event.currentTarget) && !isInKeyControl(event.target);
	}

	function crossLayerByKey(event: KeyboardEvent) {
		if (event.key !== LAYER_SWITCH_KEY || !isMoveKey(event)) return;

		if (context.move.crossToLayer(node.id, event.shiftKey ? -1 : 1)) event.preventDefault();
	}

	// An arrow that found no destination still belongs to the move, so it never scrolls the page.
	function holdArrowKey(event: KeyboardEvent) {
		if (findArrowEdge(event) !== undefined && isMoveKey(event)) event.preventDefault();
	}

	function formatStackZoneStyle(dropRegion: HTMLElement, overlay: HTMLElement) {
		const zone = dropRegion.getBoundingClientRect();
		const overlayRect = overlay.getBoundingClientRect();
		return `top: ${zone.top - overlayRect.top}px; left: ${zone.left - overlayRect.left}px; width: ${zone.width}px; height: ${zone.height}px`;
	}

	function formatCurrentStackZoneStyle() {
		const dropRegion = dropRegions.latest;
		return dropRegion && wrapper ? formatStackZoneStyle(dropRegion, wrapper) : undefined;
	}

	function findMoveTrigger(clientX: number, clientY: number) {
		return document
			.elementsFromPoint(clientX, clientY)
			.find((element) => moveTriggerElements.some((trigger) => trigger === element));
	}
</script>

<!-- This element holds the moving pane and its move targets, so it receives the F6 that crosses layers and the arrows in move mode. The controls inside are the interactive elements. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={element}
	class="relative isolate size-full min-h-0 min-w-0"
	onkeydown={onframekeydown}
>
	<!-- It comes before the wrapper in the DOM, so Tab from the wrapper still reaches the pane's own controls and then the destinations, and Shift+Tab reaches it. -->
	{#if isMoving && context.move.isFloatOffered && context.move.label !== undefined}
		<button
			aria-label={formatFloatName(context.move.label)}
			class="absolute top-2/3 left-1/2 z-40 min-h-6 min-w-6 -translate-x-1/2 cursor-pointer rounded-sm border border-info-dark bg-info-light px-2 py-1 text-xs text-info-dark focus-ring"
			type="button"
			onclick={() => context.move.float()}
		>
			Float
		</button>
	{/if}
	<!-- The consumer's Panes.DragTrigger is the control. This element is the pane's drop surface and receives the arrow keys that leave the moving pane. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		bind:this={wrapper}
		class="peer relative size-full min-h-0 min-w-0 focus-ring-inset data-drag-armed:outline-2 data-drag-armed:-outline-offset-2 data-drag-armed:outline-info-dark data-drag-armed:outline-solid data-moving:focus:outline-2 data-moving:focus:-outline-offset-2 data-moving:focus:outline-link data-moving:focus:outline-solid"
		tabindex="-1"
		inert={destination !== undefined && !isMoving}
		data-stacked={stack ? '' : undefined}
		data-floating={floatEntryId === undefined ? undefined : ''}
		data-hidden={isShown ? undefined : ''}
		data-moving={isMoving ? '' : undefined}
		data-drag-armed={isDragArmed ? '' : undefined}
		onkeydown={onwrapperkeydown}
	>
		{@render context.pane(node, paneState)}
		<div
			class={[
				'absolute inset-0 z-20',
				context.drag.source === undefined ? 'pointer-events-none' : 'cursor-grabbing'
			]}
			data-drop-overlay
		></div>
		{#if dragOver && !showsPreviewTab}
			<div
				class={[
					'pointer-events-none absolute z-20 bg-info-medium/50 motion-safe:transition-all',
					INDICATOR_CLASSES_BY_REGION[dragOver.target.region]
				]}
				style={dropIndicatorStyle}
				data-drop-indicator={dragOver.target.region}
			></div>
		{/if}
	</div>
	{#if movingNoticeText !== undefined}
		<!-- The wash gives way by the outline's width while the wrapper is focused, so it does not tint the outline. -->
		<div
			class="pointer-events-none absolute inset-0 z-30 bg-gray-2/80 peer-focus:inset-0.5"
			data-moving-wash
		></div>
		<div
			class="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-2"
			data-moving-notice
		>
			<p class="max-w-full rounded-sm bg-info-light px-2 py-1 text-center text-xs text-info-dark">
				{movingNoticeText}
			</p>
		</div>
	{/if}
	{#if destination !== undefined && context.move.label !== undefined}
		<MoveTarget
			paneId={node.id}
			{destination}
			movingLabel={context.move.label}
			{measureStackRect}
			measureBodyRect={() => bodies.latest?.getBoundingClientRect()}
			findInsertionIndex={findMoveTabIndex}
			{findMoveTrigger}
			onpreview={(insertion) => (moveInsertion = insertion)}
		/>
	{/if}
</div>
