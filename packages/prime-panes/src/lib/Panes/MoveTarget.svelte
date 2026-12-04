<script lang="ts">
	import { onMount } from 'svelte';

	import { computeNearestEdge, computePaneDropRegion, computeStackSide } from '../drop-region.ts';
	import type { DropRect, DropRegion, EdgeRegion } from '../drop-region.ts';

	import { findArrowEdge, stepInsertion, stepRegion } from './arrow-regions.ts';
	import { INDICATOR_CLASSES_BY_REGION } from './indicator-geometry.ts';
	import type { MoveDestination } from './move-destination.ts';
	import {
		EMPTY_REGION_STRIP_PX,
		innerEdgeStyleBySide,
		MARK_BUTTONS,
		MARK_SELECTOR
	} from './move-target.ts';
	import type { Press, StackPlacement } from './move-target.ts';
	import { formatDestinationName, formatReorderName, formatTargetName } from './move-wording.ts';
	import type { TabInsertion } from './tab-list.ts';
	import { usePanes } from './usePanes.svelte.ts';

	interface Props {
		paneId: string;
		destination: MoveDestination;
		movingLabel: string;
		measureStackRect: () => DropRect | undefined;
		measureBodyRect: () => DropRect | undefined;
		findMoveTrigger: (clientX: number, clientY: number) => Element | undefined;
		findInsertionIndex: (clientX: number, clientY: number) => number | undefined;
		onpreview: (insertion: TabInsertion | undefined) => void;
	}

	const {
		paneId,
		destination,
		movingLabel,
		measureStackRect,
		measureBodyRect,
		findMoveTrigger,
		findInsertionIndex,
		onpreview
	}: Props = $props();

	const context = usePanes();

	let group = $state<HTMLElement>();
	let isHovered = $state(false);
	let isFocusEngaged = $state(false);
	let previewedRegion = $state<DropRegion>();
	let previewedIndex = $state<number>();
	let rovingRegion = $state<DropRegion>();
	let stackPlacement = $state<StackPlacement>({
		box: { left: 0, top: 0, width: 0, height: EMPTY_REGION_STRIP_PX },
		side: 'top'
	});

	let press: Press | undefined;

	const label = $derived(destination.label);
	const regions = $derived(destination.regions);
	const offeredMarks = $derived(MARK_BUTTONS.filter((mark) => regions.includes(mark.region)));
	const region = $derived(context.move.findSelectedRegion(paneId) ?? regions[0]);
	const tabStopRegion = $derived(
		rovingRegion !== undefined && regions.includes(rovingRegion) ? rovingRegion : regions[0]
	);

	const swapLabel = $derived(context.move.slotLabel ?? movingLabel);
	const isEngaged = $derived(isHovered || isFocusEngaged || previewedRegion !== undefined);
	const insertion = $derived(destination.insertion);
	const insertionIndex = $derived(
		insertion &&
			Math.min(
				context.move.findSelectedIndex(paneId) ?? insertion.defaultIndex,
				insertion.lastIndex
			)
	);

	const tabPosition = $derived(
		insertion && insertionIndex !== undefined
			? { position: insertionIndex + 1, total: insertion.total }
			: undefined
	);
	// A stacked target previews the placement as a tab in its strip, so a box over the region would only hide the tab labels.
	const showsPreviewTab = $derived(region === 'stack' && insertion !== undefined);
	const previewedInsertion = $derived.by((): TabInsertion | undefined => {
		if (!isEngaged || region !== 'stack' || insertion === undefined) return undefined;
		if (insertionIndex === undefined) return undefined;

		const liftedId = insertion.isReorder ? context.move.id : undefined;
		return { index: insertionIndex, panes: context.move.panes, liftedId };
	});

	const stackPreviewStyle = $derived.by(() => {
		const { left, top, width, height } = stackPlacement.box;
		return `left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px`;
	});

	onMount(() => {
		stackPlacement = measureStackPlacement();
		return context.registry.registerDestination(paneId, select);
	});

	$effect(() => {
		onpreview(previewedInsertion);
		return () => onpreview(undefined);
	});

	// A region that shows only in move mode has no rect until then, so engaging measures it again.
	$effect(() => {
		if (group === undefined || !isEngaged) return;

		stackPlacement = measureStackPlacement();
	});

	function measureStackPlacement(): StackPlacement {
		const paneRect = group!.getBoundingClientRect();
		const regionRect = measureStackRect();
		if (regionRect === undefined || regionRect.width === 0 || regionRect.height === 0) {
			const box = { left: 0, top: 0, width: paneRect.width, height: EMPTY_REGION_STRIP_PX };
			return { box, side: 'top' };
		}

		const box = {
			left: regionRect.left - paneRect.left,
			top: regionRect.top - paneRect.top,
			width: regionRect.width,
			height: regionRect.height
		};

		return { box, side: computeStackSide(regionRect, measureBodyRect() ?? paneRect) };
	}

	function formatMarkStyle(markRegion: DropRegion) {
		const { box, side } = stackPlacement;
		if (markRegion === 'stack') {
			return `left: ${box.left + box.width / 2}px; top: ${box.top + box.height / 2}px`;
		}

		return markRegion === side ? innerEdgeStyleBySide[side](box) : undefined;
	}

	function formatName(targetRegion: DropRegion) {
		if (targetRegion === 'stack' && insertion?.isReorder && tabPosition) {
			return formatReorderName(movingLabel, tabPosition);
		}

		const moving = targetRegion === 'center' ? swapLabel : movingLabel;
		return formatTargetName(
			targetRegion,
			moving,
			label,
			targetRegion === 'stack' ? tabPosition : undefined
		);
	}

	function resolveBarTone(markRegion: DropRegion) {
		return region === markRegion ? 'bg-info-dark' : 'bg-gray-8 opacity-70';
	}

	function queryButton(buttonRegion: DropRegion) {
		return group?.querySelector<HTMLElement>(`[data-move-button="${buttonRegion}"]`);
	}

	function select(next: DropRegion) {
		context.move.selectRegion(paneId, next);
		queryButton(next)?.focus();
	}

	// A mark that overlaps another region, such as the edge mark beside the stack region, wins under the pointer.
	function findMarkedRegion(target: EventTarget | null) {
		const mark = target instanceof Element ? target.closest<HTMLElement>(MARK_SELECTOR) : null;
		return regions.find((candidate) => candidate === mark?.dataset.moveButton);
	}

	function findPointedIndex(event: PointerEvent) {
		if (insertion === undefined) return undefined;

		const index = findInsertionIndex(event.clientX, event.clientY);
		return index === undefined ? undefined : Math.min(index, insertion.lastIndex);
	}

	function findPointedRegion(event: PointerEvent & { currentTarget: HTMLElement }) {
		const markedRegion = findMarkedRegion(event.target);
		if (markedRegion !== undefined) return markedRegion;

		const { clientX, clientY } = event;
		const frameRect = measureBodyRect() ?? event.currentTarget.getBoundingClientRect();
		const pointed = computePaneDropRegion(clientX, clientY, frameRect, measureStackRect());
		return regions.includes(pointed) ? pointed : computeNearestEdge(clientX, clientY, frameRect);
	}

	function selectPointed(event: PointerEvent & { currentTarget: HTMLElement }): Press {
		const pointedRegion = findPointedRegion(event);
		const pointedIndex = pointedRegion === 'stack' ? findPointedIndex(event) : undefined;
		context.move.selectRegion(paneId, pointedRegion);
		if (pointedIndex !== undefined) context.move.selectIndex(paneId, pointedIndex);
		return { region: pointedRegion, index: pointedIndex, isTouch: event.pointerType === 'touch' };
	}

	// A drag that starts on a pointer event ends the move and unmounts this target before the event reaches it.
	function hasMoveEnded() {
		return context.move.source === undefined;
	}

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (hasMoveEnded()) return;

		press = selectPointed(event);
		if (!press.isTouch) return;

		context.move.announce(formatName(press.region));
		// A touch tap does not focus a button in every browser, and focus moving away ends the preview.
		queryButton(tabStopRegion)?.focus();
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (hasMoveEnded()) return;

		selectPointed(event);
	}

	function onbuttonclick(buttonRegion: DropRegion) {
		const clicked = press;
		press = undefined;
		if (
			clicked?.isTouch &&
			(clicked.region !== previewedRegion || clicked.index !== previewedIndex)
		) {
			previewedRegion = clicked.region;
			previewedIndex = clicked.index;
			return;
		}
		// A click with no pointer press before it came from a keyboard or assistive technology, and means its own button.
		const placedRegion = clicked === undefined ? buttonRegion : region;
		context.move.place(
			destination,
			placedRegion,
			placedRegion === 'stack' ? insertionIndex : undefined
		);
	}

	// Only the moving pane's own slot has no full-pane button, so a pointer click there lands on the group itself.
	function ongroupclick(event: MouseEvent & { currentTarget: HTMLElement }) {
		if (event.target !== event.currentTarget || press === undefined) return;

		const coveredTrigger = findMoveTrigger(event.clientX, event.clientY);
		if (coveredTrigger instanceof HTMLElement) {
			press = undefined;
			coveredTrigger.click();
			return;
		}

		onbuttonclick(region);
	}

	function onbuttonfocus(
		buttonRegion: DropRegion,
		event: FocusEvent & { currentTarget: HTMLElement }
	) {
		rovingRegion = buttonRegion;
		// An edge button is invisible until its destination is engaged, so focusing one engages it.
		isFocusEngaged ||= buttonRegion !== 'center' || event.currentTarget.matches(':focus-visible');
		if (!isFocusEngaged || press !== undefined || buttonRegion === region) return;

		context.move.selectRegion(paneId, buttonRegion);
	}

	function onfocusout(event: FocusEvent & { currentTarget: HTMLElement }) {
		if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
			return;
		}

		isFocusEngaged = false;
		previewedRegion = undefined;
		previewedIndex = undefined;
		press = undefined;
	}

	// Arrows along the strip choose a gap. A stack region down a side has no tabs along the arrows, so only a reorder takes them.
	function stepInsertionBy(edge: EdgeRegion) {
		if (tabStopRegion !== 'stack' || insertion === undefined || insertionIndex === undefined) {
			return false;
		}

		const side = measureStackPlacement().side;
		if (!insertion.isReorder && side !== 'top' && side !== 'bottom') return false;

		const next = stepInsertion(insertionIndex, edge, insertion.lastIndex);
		if (next === undefined) return false;

		context.move.selectIndex(paneId, next);
		context.move.announce(formatName('stack'));
		return true;
	}

	function onkeydown(event: KeyboardEvent) {
		isFocusEngaged = true;
		press = undefined;

		const edge = findArrowEdge(event);
		if (edge === undefined) return;

		if (stepInsertionBy(edge)) {
			event.preventDefault();
			return;
		}

		const next = stepRegion(tabStopRegion, edge, regions, measureStackPlacement().side);
		if (next === undefined) {
			if (context.move.crossToNeighbor(paneId, edge)) event.preventDefault();
			return;
		}

		event.preventDefault();
		select(next);
	}
</script>

<!-- The group holds the controls. It only delegates the keyboard and pointer events of its buttons. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	bind:this={group}
	aria-label={formatDestinationName(movingLabel, label)}
	class="absolute inset-0 z-30"
	role="group"
	data-move-target={region}
	onpointerenter={() => (isHovered = true)}
	onpointerleave={() => (isHovered = false)}
	{onpointerdown}
	{onpointermove}
	onpointercancel={() => (press = undefined)}
	onclick={ongroupclick}
	{onkeydown}
	{onfocusout}
>
	{#if regions.includes('center')}
		<button
			aria-label={formatName('center')}
			class="absolute inset-0 z-10 cursor-pointer focus-ring-inset"
			type="button"
			tabindex={tabStopRegion === 'center' ? 0 : -1}
			data-move-button="center"
			onclick={() => onbuttonclick('center')}
			onfocus={(event) => onbuttonfocus('center', event)}
		></button>
	{/if}
	{#if isEngaged && !showsPreviewTab}
		<div class="pointer-events-none absolute inset-0" aria-hidden="true">
			<div
				class={[
					'absolute flex items-center justify-center bg-info-medium/50 motion-safe:transition-all',
					INDICATOR_CLASSES_BY_REGION[region]
				]}
				style={region === 'stack' ? stackPreviewStyle : undefined}
				data-move-preview={region}
			>
				<span class="max-w-full truncate rounded-sm bg-info-light px-2 py-1 text-xs text-info-dark">
					{movingLabel}
				</span>
			</div>
		</div>
	{/if}
	{#each offeredMarks as { region: markRegion, buttonClasses, barClasses } (markRegion)}
		<button
			aria-label={formatName(markRegion)}
			class={[
				'absolute z-20 flex cursor-pointer rounded-sm focus-ring',
				buttonClasses,
				{ 'pointer-events-none opacity-0': !isEngaged }
			]}
			style={formatMarkStyle(markRegion)}
			type="button"
			tabindex={tabStopRegion === markRegion ? 0 : -1}
			data-move-button={markRegion}
			onclick={() => onbuttonclick(markRegion)}
			onfocus={(event) => onbuttonfocus(markRegion, event)}
		>
			<span
				class={['rounded-full motion-safe:transition-all', barClasses, resolveBarTone(markRegion)]}
			></span>
			{#if markRegion === 'stack'}
				<span
					class={[
						'absolute top-1.5 left-2 h-1 w-3 rounded-t-full motion-safe:transition-all',
						resolveBarTone(markRegion)
					]}
				></span>
			{/if}
		</button>
	{/each}
</div>
