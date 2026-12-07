import { SvelteSet } from 'svelte/reactivity';

import type { DropRegion } from '../drop-region.ts';
import type { FloatRect, LayoutNode } from '../layout.ts';
import type { Slot } from '../node-kind.ts';

import type { DragPoint } from './drag.svelte.ts';
import { resolveDockSource } from './drag-source.ts';
import type { DockSource, DragSource } from './drag-source.ts';
import type { DropTarget } from './drop-target.ts';
import { findSlotShownPaneId } from './shown-pane.ts';
import type { PaneBounds } from './spatial-neighbor.ts';

const moveTriggerServes: Record<DragSource['type'], (target: DragSource['type']) => boolean> = {
	pane: () => true,
	stack: (target) => target === 'stack',
	float: (target) => target === 'float'
};

export interface PaneRegistration extends RegisteredPane {
	id: string;
}

export interface PanesRegistry {
	registerPane: (paneId: string, pane: RegisteredPane) => () => void;
	registerFloat: (entryId: string, floatWindow: RegisteredFloatWindow) => () => void;
	registerDropSurface: (
		paneId: string,
		element: HTMLElement,
		findDropTarget: (point: DragPoint) => DropTarget | undefined
	) => () => void;
	registerDestination: (paneId: string, select: (region: DropRegion) => void) => () => void;
	registerPanel: (paneId: string) => () => void;
	hasPanel: (paneId: string) => boolean;
	recordMoveTrigger: (paneId: string, target: DragSource['type']) => void;
	hasMoveTrigger: (paneId: string, type: DragSource['type']) => boolean;
	findPane: (paneId: string | undefined) => PaneRegistration | undefined;
	findDestination: (paneId: string | undefined) => DestinationRegistration | undefined;
	findDropTarget: (point: DragPoint) => { paneId: string; target: DropTarget } | undefined;
	collectShownPanes: (slots: readonly Slot<unknown>[]) => PaneRegistration[];
	measureDrawnRect: (entryId: string) => FloatRect | undefined;
	/** The pane's rendered rect in its root's box. */
	measurePaneBox: (paneId: string | undefined) => FloatRect | undefined;
	/** A `float` source resolves to what its window holds. */
	resolveDockSource: (
		source: DragSource,
		triggerPaneId: string | undefined
	) => DockSource | undefined;
}

interface RegisteredPane {
	/** The innermost float entry holding the pane, or `undefined` in the base. */
	layer: string | undefined;
	focus: () => void;
	focusWrapper: () => void;
	bounds: () => PaneBounds | undefined;
	rootBounds: () => PaneBounds | undefined;
	element: () => HTMLElement | undefined;
	/**
	 * The region a move-mode visit to the pane selects first, or `undefined` when it is no
	 * destination.
	 */
	firstMoveRegion: () => DropRegion | undefined;
}

interface RegisteredFloatWindow {
	drawnRect: () => FloatRect;
	content: () => LayoutNode<unknown>;
}

interface DestinationRegistration {
	id: string;
	select: (region: DropRegion) => void;
}

interface RegisteredFloat extends RegisteredFloatWindow {
	id: string;
}

interface DropSurface {
	paneId: string;
	element: HTMLElement;
	findDropTarget: (point: DragPoint) => DropTarget | undefined;
}

export function createRegistry(): PanesRegistry {
	let panes: PaneRegistration[] = [];
	let floats: RegisteredFloat[] = [];
	let dropSurfaces: DropSurface[] = [];
	let destinations: DestinationRegistration[] = [];
	let moveTriggers: { paneId: string; target: DragSource['type'] }[] = [];
	const panelPaneIds = new SvelteSet<string>();

	function findPane(paneId: string | undefined) {
		return panes.findLast((registered) => registered.id === paneId);
	}

	function findFloat(entryId: string) {
		return floats.findLast((float) => float.id === entryId);
	}

	function findDropSurface({ clientX, clientY }: DragPoint) {
		function isSurface(element: Element) {
			return dropSurfaces.some((surface) => surface.element === element);
		}

		const hit = document.elementsFromPoint(clientX, clientY).find(isSurface);
		return dropSurfaces.find((surface) => surface.element === hit);
	}

	return {
		registerPane: (paneId, pane) => {
			const registered = { id: paneId, ...pane };
			panes = [...panes, registered];
			return () => {
				panes = panes.filter((other) => other !== registered);
			};
		},
		registerFloat: (entryId, floatWindow) => {
			const registered = { id: entryId, ...floatWindow };
			floats = [...floats, registered];
			return () => {
				floats = floats.filter((other) => other !== registered);
			};
		},
		registerDropSurface: (paneId, element, findDropTarget) => {
			const surface = { paneId, element, findDropTarget };
			dropSurfaces = [...dropSurfaces, surface];
			return () => {
				dropSurfaces = dropSurfaces.filter((other) => other !== surface);
			};
		},
		registerDestination: (paneId, select) => {
			const registered = { id: paneId, select };
			destinations = [...destinations, registered];
			return () => {
				destinations = destinations.filter((other) => other !== registered);
			};
		},
		registerPanel: (paneId) => {
			panelPaneIds.add(paneId);
			return () => panelPaneIds.delete(paneId);
		},
		hasPanel: (paneId) => panelPaneIds.has(paneId),
		recordMoveTrigger: (paneId, target) => {
			if (!moveTriggers.some((trigger) => trigger.paneId === paneId && trigger.target === target)) {
				moveTriggers = [...moveTriggers, { paneId, target }];
			}
		},
		hasMoveTrigger: (paneId, type) =>
			moveTriggers.some(
				(trigger) => trigger.paneId === paneId && moveTriggerServes[type](trigger.target)
			),
		findPane,
		findDestination: (paneId) => destinations.findLast((registered) => registered.id === paneId),
		findDropTarget: (point) => {
			const surface = findDropSurface(point);
			const target = surface?.findDropTarget(point);
			return surface && target ? { paneId: surface.paneId, target } : undefined;
		},
		collectShownPanes: (slots) =>
			slots.flatMap((slot) => {
				const registered = findPane(findSlotShownPaneId(slot));
				return registered ? [registered] : [];
			}),
		measureDrawnRect: (entryId) => findFloat(entryId)?.drawnRect(),
		measurePaneBox: (paneId) => {
			const registered = findPane(paneId);
			const pane = registered?.bounds();
			const root = registered?.rootBounds();
			if (!pane || !root) return undefined;

			return {
				x: pane.left - root.left,
				y: pane.top - root.top,
				width: pane.right - pane.left,
				height: pane.bottom - pane.top
			};
		},
		resolveDockSource: (source, triggerPaneId) => {
			if (source.type !== 'float') return source;

			const content = findFloat(source.id)?.content();
			return content && resolveDockSource(content, triggerPaneId);
		}
	};
}
