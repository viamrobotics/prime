import { DEV } from 'esm-env';

import type { DropRegion } from '../drop-region.ts';
import { setFloatRect } from '../FloatPanes/float-tree.ts';
import type { FloatRect, LayoutNode, PaneNode, StackNode } from '../layout.ts';

import type { DragPreview } from './drag-preview.ts';
import {
	collectSourcePanes,
	findSourceShownPaneId,
	formatSourceLabel,
	resolvePaneLabel
} from './drag-source.ts';
import type { DockSource, DragSource, FloatSource } from './drag-source.ts';
import { resolveDropTarget } from './drop-target.ts';
import type { DropTarget } from './drop-target.ts';
import { missingMoveTriggerWarnings } from './move-wording.ts';
import { floatDockSource, rearrange } from './rearrange.ts';
import type { PanesRegistry } from './registry.ts';

export interface DragPoint {
	clientX: number;
	clientY: number;
}

export interface PanesDrag<TData> {
	/**
	 * What the drag acts on now. Docking and floating act on a pane or a stack, even when the press
	 * named a window.
	 */
	readonly source: DragSource | undefined;
	/**
	 * Whether a running drag docks onto a drop target. Repositioning a window and floating at the
	 * pointer drop onto no pane, so neither counts.
	 */
	readonly isDock: boolean;
	readonly press: DragPress | undefined;
	readonly point: DragPoint | undefined;
	readonly over: DragOver | undefined;
	readonly preview: DragPreview<TData> | undefined;
	/** While a window is repositioned, it is drawn at `rect`, before clamping. */
	readonly floatPreview: FloatDragPreview | undefined;
	hold: (paneId: string, source: DragSource) => void;
	arm: (paneId: string, source: DragSource) => void;
	disarm: () => void;
	/**
	 * Starts a drag from the armed press. `origin` is where the press began. Returns whether it
	 * started.
	 */
	start: (point: DragPoint, origin: DragPoint) => boolean;
	move: (point: DragPoint) => void;
	/**
	 * Ends the drag and applies it. A dock drag cancels when the pointer is over no drop target. A
	 * reposition writes the window's rect, and a float drag adds a window.
	 */
	finish: () => void;
	/** Ends the drag and leaves `layout` untouched. */
	cancel: () => void;
	/**
	 * Shift inverts a drag between moving a window and docking, and between docking and floating. It
	 * takes effect live.
	 */
	setShift: (isHeld: boolean) => void;
	findTarget: (
		node: PaneNode<unknown>,
		stack: StackNode<unknown> | undefined,
		region: DropRegion,
		index?: number
	) => DropTarget | undefined;
}

interface DragPress {
	paneId: string;
	source: DragSource;
	// `held` waits out the hold. `armed` starts a drag once the pointer moves far enough.
	phase: 'held' | 'armed';
}

interface DragOver {
	paneId: string;
	target: DropTarget;
}

interface FloatDragPreview {
	entryId: string;
	rect: FloatRect;
}

// `reposition` moves a window, `dock` drops a pane or stack onto a drop target, and `float` makes a window of a pane or stack.
type DragMode = 'reposition' | 'dock' | 'float';

interface FloatDragStart {
	entryId: string;
	rect: FloatRect;
}

type Release =
	| { mode: 'reposition'; entryId: string; rect: FloatRect }
	| { mode: 'dock'; source: DockSource; target: DropTarget }
	| { mode: 'float'; source: DockSource; rect: FloatRect };

interface DragOptions<TData> {
	registry: PanesRegistry;
	layout: () => LayoutNode<TData> | undefined;
	reorderable: () => boolean;
	paneLabel: () => (pane: PaneNode<TData>) => string;
	update: (transform: (root: LayoutNode<TData>) => LayoutNode<TData> | undefined) => boolean;
	onstart: () => void;
}

export function createDrag<TData>({
	registry,
	layout,
	reorderable,
	paneLabel,
	update,
	onstart
}: DragOptions<TData>): PanesDrag<TData> {
	let grabbedSource = $state.raw<DragSource>();
	let isShiftHeld = $state(false);
	let press = $state.raw<DragPress>();
	let point = $state.raw<DragPoint>();
	let over = $state.raw<DragOver>();
	let floatPreview = $state.raw<FloatDragPreview>();
	let floatDragStart: FloatDragStart | undefined;
	let origin: DragPoint | undefined;
	let pointerAt: DragPoint | undefined;
	let warnedDrags: { paneId: string; type: DragSource['type'] }[] = [];

	const mode = $derived(grabbedSource && computeDragMode(grabbedSource, isShiftHeld));
	const carriedSource = $derived(
		grabbedSource && registry.resolveDockSource(grabbedSource, press?.paneId)
	);

	const source = $derived(mode === 'reposition' ? grabbedSource : carriedSource);
	const preview = $derived.by<DragPreview<TData> | undefined>(() => {
		const previewed = mode === 'reposition' ? undefined : carriedSource;
		if (previewed === undefined) return undefined;

		const root = layout();
		return {
			type: previewed.type,
			form: over?.target.region === 'stack' ? 'tab' : 'pane',
			panes: collectSourcePanes(root, previewed),
			label: formatSourceLabel(root, previewed, paneLabel())
		};
	});

	function cancel() {
		grabbedSource = undefined;
		isShiftHeld = false;
		press = undefined;
		point = undefined;
		over = undefined;
		floatPreview = undefined;
		floatDragStart = undefined;
		origin = undefined;
		pointerAt = undefined;
	}

	function startRepositioning({ id }: FloatSource) {
		const rect = registry.measureDrawnRect(id);
		if (rect === undefined) return false;

		floatDragStart = { entryId: id, rect };
		return true;
	}

	function repositionTo({ clientX, clientY }: DragPoint) {
		if (floatDragStart === undefined || origin === undefined) return;

		const { entryId, rect } = floatDragStart;
		// A rect is whole pixels, as a resize makes it, and pointer coordinates carry sub-pixel noise.
		floatPreview = {
			entryId,
			rect: {
				...rect,
				x: Math.round(rect.x + clientX - origin.clientX),
				y: Math.round(rect.y + clientY - origin.clientY)
			}
		};
	}

	// Each mode clears what the others leave behind, so a live switch starts from a clean state.
	function followPointer(next: DragPoint) {
		pointerAt = next;
		switch (mode) {
			case 'reposition':
				point = undefined;
				over = undefined;
				repositionTo(next);
				return;
			case 'dock':
				floatPreview = undefined;
				point = next;
				over = registry.findDropTarget(next);
				return;
			case 'float':
				floatPreview = undefined;
				point = next;
				over = undefined;
				return;
			case undefined:
				return;
			default:
				return mode satisfies never;
		}
	}

	function move(next: DragPoint) {
		if (grabbedSource !== undefined) followPointer(next);
	}

	function setShift(isHeld: boolean) {
		if (isShiftHeld === isHeld) return;

		isShiftHeld = isHeld;
		if (pointerAt !== undefined) followPointer(pointerAt);
	}

	// The slot's rendered rect, moved by how far the pointer traveled since the press.
	function computeFloatRect(dockSource: DockSource): FloatRect | undefined {
		const box = registry.measurePaneBox(findSourceShownPaneId(layout(), dockSource));
		if (!box || !origin || !pointerAt) return undefined;

		return {
			x: Math.round(box.x + pointerAt.clientX - origin.clientX),
			y: Math.round(box.y + pointerAt.clientY - origin.clientY),
			width: Math.round(box.width),
			height: Math.round(box.height)
		};
	}

	function readRelease(): Release | undefined {
		const grabbed = grabbedSource;
		if (grabbed === undefined) return undefined;

		switch (mode) {
			case 'reposition': {
				const rect = registry.measureDrawnRect(grabbed.id);
				return rect && { mode: 'reposition', entryId: grabbed.id, rect };
			}
			case 'dock': {
				const target = over?.target;
				return carriedSource && target && { mode: 'dock', source: carriedSource, target };
			}
			case 'float': {
				const rect = carriedSource && computeFloatRect(carriedSource);
				return carriedSource && rect && { mode: 'float', source: carriedSource, rect };
			}
			case undefined:
				return undefined;
			default:
				return mode satisfies never;
		}
	}

	function applyRelease(release: Release) {
		switch (release.mode) {
			case 'reposition':
				update((root) => setFloatRect(root, release.entryId, release.rect));
				return;
			case 'dock':
				update((root) => rearrange(root, release.source, release.target));
				return;
			case 'float':
				update((root) => floatDockSource(root, release.source, release.rect));
				return;
			default:
				return release satisfies never;
		}
	}

	function warnWithoutMoveTrigger(paneId: string, type: DragSource['type']) {
		const hasWarned = warnedDrags.some(
			(warned) => warned.paneId === paneId && warned.type === type
		);

		if (!DEV || registry.hasMoveTrigger(paneId, type) || hasWarned) return;

		warnedDrags = [...warnedDrags, { paneId, type }];
		const label = resolvePaneLabel(layout(), paneId, paneLabel());
		console.warn(missingMoveTriggerWarnings[type](label));
	}

	function start(next: DragPoint, pressOrigin: DragPoint) {
		if (!reorderable() || press?.phase !== 'armed') return false;

		const { paneId, source: pressed } = press;
		if (pressed.type === 'float' && !startRepositioning(pressed)) return false;

		onstart();
		grabbedSource = pressed;
		origin = pressOrigin;
		warnWithoutMoveTrigger(paneId, pressed.type);
		move(next);
		return true;
	}

	function finish() {
		const release = readRelease();
		cancel();
		if (reorderable() && release) applyRelease(release);
	}

	return {
		get source() {
			return source;
		},
		get isDock() {
			return source !== undefined && mode === 'dock';
		},
		get press() {
			return press;
		},
		get point() {
			return point;
		},
		get over() {
			return over;
		},
		get preview() {
			return preview;
		},
		get floatPreview() {
			return floatPreview;
		},
		hold: (paneId, held) => {
			if (reorderable()) press = { paneId, source: held, phase: 'held' };
		},
		arm: (paneId, armed) => {
			if (reorderable()) press = { paneId, source: armed, phase: 'armed' };
		},
		disarm: () => {
			press = undefined;
		},
		start,
		move,
		finish,
		cancel,
		setShift,
		findTarget: (node, stack, region, index) =>
			source && resolveDropTarget(source, node, stack, region, index)
	};
}

// Shift inverts a press's default. A float source moves its window and docks with Shift. A pane or stack docks and floats with Shift.
function computeDragMode(source: DragSource, isShiftHeld: boolean): DragMode {
	if (source.type === 'float') return isShiftHeld ? 'dock' : 'reposition';
	return isShiftHeld ? 'float' : 'dock';
}
