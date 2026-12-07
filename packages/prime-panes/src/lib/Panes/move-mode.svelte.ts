import { tick } from 'svelte';

import type { DropRegion, EdgeRegion } from '../drop-region.ts';
import { DEFAULT_FLOAT_MIN_SIZE } from '../FloatPanes/float-geometry.ts';
import type { FloatRect, LayoutNode, PaneNode, StackNode } from '../layout.ts';

import { OPPOSITE_EDGE } from './arrow-regions.ts';
import {
	collectSourcePanes,
	findSourceShownPaneId,
	formatSlotLabel,
	formatSourceLabel,
	isSourcePresent,
	resolvePaneLabel
} from './drag-source.ts';
import type { DockSource, DragSource } from './drag-source.ts';
import { findSkippedPaneId, hasDestination, isInWindow } from './drop-target.ts';
import { listSlots } from './list-panes.ts';
import { buildOwnSlotDestination, buildSlotDestination } from './move-destination.ts';
import type { DestinationZones, MoveDestination } from './move-destination.ts';
import {
	CANCELED_MESSAGE,
	formatDockedMessage,
	formatFloatedMessage,
	formatPlacedMessage,
	formatRejectedMessage,
	formatReorderedMessage,
	formatStartedMessage
} from './move-wording.ts';
import { floatDockSource, rearrange } from './rearrange.ts';
import type { PaneRegistration, PanesRegistry } from './registry.ts';
import { findNeighbor } from './spatial-neighbor.ts';

const FLOAT_OFFSET_PX = 10;

export interface PanesMoveMode<TData> {
	readonly id: string | undefined;
	readonly source: DockSource | undefined;
	readonly label: string | undefined;
	/** A stacked moving pane stands for its whole stack. */
	readonly slotLabel: string | undefined;
	readonly panes: readonly PaneNode<TData>[];
	/** Whether the moving pane or stack can float, which it cannot once it is in a window. */
	readonly isFloatOffered: boolean;
	readonly announcement: string;
	/**
	 * Starts a move from the trigger in `paneId`. A `float` source moves the window's content, or the
	 * pane holding the trigger when the window holds a split. Does nothing without a destination.
	 */
	start: (paneId: string, source: DragSource) => void;
	/**
	 * Whether `source` is moving. `triggerPaneId` is the pane holding the trigger, which stands for a
	 * `float` source's window.
	 */
	isMoving: (source: DragSource, triggerPaneId?: string) => boolean;
	/**
	 * Floats the moving pane or stack where it is drawn, offset 10 pixels right and down, and ends the
	 * move.
	 */
	float: () => void;
	/** Ends a move with the canceled message, returning focus as a placement does. */
	cancel: () => void;
	/** Ends a move with the canceled message, leaving focus where it is. */
	abandon: () => void;
	findDestination: (
		node: PaneNode<unknown>,
		stack: StackNode<unknown> | undefined,
		zones: DestinationZones
	) => MoveDestination | undefined;
	/**
	 * An omitted `index` takes `insertion.defaultIndex`: the end of the stack, or the moving pane's
	 * own position on a reorder.
	 */
	place: (
		destination: Pick<MoveDestination, 'targetId' | 'label' | 'insertion'>,
		region: DropRegion,
		index?: number
	) => void;
	findSelectedRegion: (paneId: string) => DropRegion | undefined;
	selectRegion: (paneId: string, region: DropRegion) => void;
	findSelectedIndex: (paneId: string) => number | undefined;
	selectIndex: (paneId: string, index: number) => void;
	/** Speaks `message` in the status region, only during a move. */
	announce: (message: string) => void;
	/** Speaks `message` in the status region, whether or not a move is in progress. */
	notify: (message: string) => void;
	focusPane: () => Promise<void>;
	crossToNeighbor: (paneId: string, direction: EdgeRegion) => boolean;
	/**
	 * Moves to the first destination of the next layer, the base and then each window in DOM order,
	 * wrapping. `step` -1 goes back.
	 *
	 * @returns Whether a destination was selected.
	 */
	crossToLayer: (paneId: string, step: LayerStep) => boolean;
}

type LayerStep = 1 | -1;

interface MoveInProgress {
	triggerPaneId: string;
	source: DockSource;
}

interface MoveModeOptions<TData> {
	registry: PanesRegistry;
	layout: () => LayoutNode<TData> | undefined;
	reorderable: () => boolean;
	paneLabel: () => (pane: PaneNode<TData>) => string;
	update: (transform: (root: LayoutNode<TData>) => LayoutNode<TData> | undefined) => boolean;
}

export function createMoveMode<TData>({
	registry,
	layout,
	reorderable,
	paneLabel,
	update
}: MoveModeOptions<TData>): PanesMoveMode<TData> {
	let moving = $state.raw<MoveInProgress>();
	let announcement = $state('');
	let selectedRegions = $state<Record<string, DropRegion>>({});
	let selectedIndices = $state<Record<string, number>>({});

	const source = $derived.by(() => {
		if (!reorderable() || moving === undefined) return undefined;

		const { source: moved } = moving;
		return isSourcePresent(layout(), moved) ? moved : undefined;
	});

	const label = $derived(source && formatSourceLabel(layout(), source, paneLabel()));
	const slotLabel = $derived(source && formatSlotLabel(layout(), source, paneLabel()));
	const panes = $derived(source ? collectSourcePanes(layout(), source) : []);
	const isFloatOffered = $derived(source !== undefined && !isInWindow(layout(), source.id));

	function finish(message: string) {
		moving = undefined;
		announcement = message;
	}

	function end(paneId: string, message: string) {
		finish(message);
		// A placement can remount the pane, so focus waits for the new trigger to register.
		void tick().then(() => registry.findPane(paneId)?.focus());
	}

	function collectShownPanes() {
		return registry.collectShownPanes(listSlots(layout()));
	}

	function findFirstDestination(shown: PaneRegistration[], layer: string | undefined) {
		for (const registered of shown) {
			if (registered.layer !== layer) continue;
			const region = registered.firstMoveRegion();
			const destination = registry.findDestination(registered.id);
			if (region !== undefined && destination !== undefined) return { destination, region };
		}

		return undefined;
	}

	function selectFirstDestination(shown: PaneRegistration[], layers: (string | undefined)[]) {
		for (const layer of layers) {
			const found = findFirstDestination(shown, layer);
			if (found === undefined) continue;
			found.destination.select(found.region);
			return true;
		}

		return false;
	}

	function leaveWindowWithoutDestination(paneId: string) {
		const shown = collectShownPanes();
		const layer = shown.find((registered) => registered.id === paneId)?.layer;
		if (layer === undefined || findFirstDestination(shown, layer) !== undefined) return;

		// The trigger's own layer holds no destination, so walking every layer from the base skips it.
		selectFirstDestination(shown, collectLayers(shown));
	}

	function resolveLabel(paneId: string) {
		return resolvePaneLabel(layout(), paneId, paneLabel());
	}

	// The window has no entry to ask for a minimum yet, so the package default applies.
	function computeFloatInPlaceRect(moved: DockSource): FloatRect | undefined {
		const box = registry.measurePaneBox(findSourceShownPaneId(layout(), moved));
		if (!box) return undefined;

		return {
			x: Math.round(box.x) + FLOAT_OFFSET_PX,
			y: Math.round(box.y) + FLOAT_OFFSET_PX,
			width: Math.max(Math.round(box.width), DEFAULT_FLOAT_MIN_SIZE.width),
			height: Math.max(Math.round(box.height), DEFAULT_FLOAT_MIN_SIZE.height)
		};
	}

	function abandon() {
		if (moving !== undefined) finish(CANCELED_MESSAGE);
	}

	function start(paneId: string, started: DragSource) {
		const moved = registry.resolveDockSource(started, paneId);
		if (!reorderable() || !moved || !hasDestination(layout(), moved)) return;

		moving = { triggerPaneId: paneId, source: moved };
		selectedRegions = {};
		selectedIndices = {};
		announcement = formatStartedMessage(formatSourceLabel(layout(), moved, paneLabel()));
		registry.findPane(paneId)?.focusWrapper();
		// Destinations register when they mount, after the move state renders.
		void tick().then(() => leaveWindowWithoutDestination(paneId));
	}

	function isMoving(candidate: DragSource, triggerPaneId?: string) {
		const moved = registry.resolveDockSource(candidate, triggerPaneId);
		return (
			source !== undefined &&
			moved !== undefined &&
			source.type === moved.type &&
			source.id === moved.id
		);
	}

	function float() {
		if (moving === undefined || source === undefined) return;

		const { triggerPaneId, source: moved } = moving;
		const movedLabel = formatSourceLabel(layout(), moved, paneLabel());
		const rect = computeFloatInPlaceRect(moved);
		const accepted = rect !== undefined && update((root) => floatDockSource(root, moved, rect));
		end(
			triggerPaneId,
			accepted ? formatFloatedMessage(movedLabel) : formatRejectedMessage(movedLabel)
		);
	}

	function findDestination(
		node: PaneNode<unknown>,
		stack: StackNode<unknown> | undefined,
		{ hasStackRegion, hasTabList }: DestinationZones
	) {
		const moved = source;
		const isShown = stack === undefined || stack.activeId === node.id;
		if (moved === undefined || !isShown) return undefined;

		switch (moved.type) {
			case 'stack':
				if (stack?.id === moved.id) return undefined;
				return buildSlotDestination(
					node,
					stack,
					hasStackRegion,
					resolveLabel(node.id),
					panes.length
				);
			case 'pane':
				if (stack?.panes.some((pane) => pane.id === moved.id)) {
					return buildOwnSlotDestination(stack, moved.id, hasTabList, resolveLabel);
				}

				if (node.id === moved.id) return undefined;
				return buildSlotDestination(
					node,
					stack,
					hasStackRegion,
					resolveLabel(node.id),
					panes.length
				);
			default:
				return moved satisfies never;
		}
	}

	function place(
		{
			targetId,
			label: targetLabel,
			insertion
		}: Pick<MoveDestination, 'targetId' | 'label' | 'insertion'>,
		region: DropRegion,
		index?: number
	) {
		if (moving === undefined || source === undefined) return;

		const { triggerPaneId, source: moved } = moving;
		const insertAt =
			region === 'stack' && insertion
				? Math.min(index ?? insertion.defaultIndex, insertion.lastIndex)
				: undefined;
		const isReorder = insertAt !== undefined && insertion?.isReorder === true;
		const movingName =
			region === 'center'
				? formatSlotLabel(layout(), moved, paneLabel())
				: formatSourceLabel(layout(), moved, paneLabel());
		const target = { targetId: isReorder ? moved.id : targetId, region, index: insertAt };
		const wasInWindow = isInWindow(layout(), moved.id);
		const accepted = update((root) => rearrange(root, moved, target));
		const isDocked = accepted && wasInWindow && !isInWindow(layout(), moved.id);
		const formatLandedMessage = isDocked ? formatDockedMessage : formatPlacedMessage;
		const placed = isReorder
			? formatReorderedMessage(movingName, { position: insertAt + 1, total: insertion.total })
			: formatLandedMessage(region, movingName, targetLabel);
		end(triggerPaneId, accepted ? placed : formatRejectedMessage(movingName));
	}

	async function focusPane() {
		// A pane that remounts registers in onMount, after the flush that removed the focused element.
		await tick();
		const registered = registry.findPane(moving?.triggerPaneId);
		if (registered) {
			registered.focus();
		} else {
			abandon();
		}
	}

	function crossToNeighbor(paneId: string, direction: EdgeRegion) {
		const skippedId = findSkippedPaneId(layout(), source);
		const neighborId = findNeighbor(
			collectPaneBounds(collectShownPanes()),
			paneId,
			direction,
			skippedId
		);

		const destination = registry.findDestination(neighborId);
		destination?.select(OPPOSITE_EDGE[direction]);
		return destination !== undefined;
	}

	function crossToLayer(paneId: string, step: LayerStep) {
		const shown = collectShownPanes();
		const current = shown.find((registered) => registered.id === paneId);
		if (source === undefined || current === undefined) return false;

		const layers = collectLayers(shown);
		const currentIndex = layers.indexOf(current.layer);
		const stepped = layers.map(
			(_, offset) => layers[(currentIndex + step * offset + layers.length) % layers.length]
		);

		return selectFirstDestination(shown, stepped.slice(1));
	}

	return {
		get id() {
			return source?.id;
		},
		get source() {
			return source;
		},
		get label() {
			return label;
		},
		get slotLabel() {
			return slotLabel;
		},
		get panes() {
			return panes;
		},
		get isFloatOffered() {
			return isFloatOffered;
		},
		get announcement() {
			return announcement;
		},
		start,
		isMoving,
		float,
		cancel: () => {
			if (moving !== undefined && source !== undefined) end(moving.triggerPaneId, CANCELED_MESSAGE);
		},
		abandon,
		findDestination,
		place,
		findSelectedRegion: (paneId) => selectedRegions[paneId],
		selectRegion: (paneId, region) => {
			if (source !== undefined) selectedRegions[paneId] = region;
		},
		findSelectedIndex: (paneId) => selectedIndices[paneId],
		selectIndex: (paneId, index) => {
			if (source !== undefined) selectedIndices[paneId] = index;
		},
		announce: (message) => {
			if (source !== undefined) announcement = message;
		},
		notify: (message) => {
			announcement = message;
		},
		focusPane,
		crossToNeighbor,
		crossToLayer
	};
}

function collectPaneBounds(shown: PaneRegistration[]) {
	return shown.flatMap((registered) => {
		const paneRect = registered.bounds();
		if (!paneRect) return [];
		const { left, right, top, bottom } = paneRect;
		return [[registered.id, { left, right, top, bottom, layer: registered.layer }] as const];
	});
}

// The base first, then each window's layer in DOM order.
function collectLayers(shown: PaneRegistration[]) {
	const windowPanes = shown
		.filter((registered) => registered.layer !== undefined)
		.sort((first, second) => (precedesInDocument(first.element(), second.element()) ? -1 : 1));

	const layers = windowPanes.map((registered) => registered.layer);
	return [undefined, ...layers.filter((layer, index) => layers.indexOf(layer) === index)];
}

function precedesInDocument(first: HTMLElement | undefined, second: HTMLElement | undefined) {
	if (!first || !second) return false;
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}
