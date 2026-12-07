import { getContext, setContext } from 'svelte';

import type { TabsReorderContext } from './useTabsReorder.svelte.ts';

export const GHOST_OFFSET_PX = 12;

const TABS_DRAG_KEY = Symbol('TabsDrag');

/** A pointer position in viewport pixels, as `clientX` and `clientY` give it. */
export interface DragPoint {
	x: number;
	y: number;
}

export interface TabsDragContext {
	readonly lifted: string | undefined;
	readonly label: string;
	readonly point: DragPoint;
	readonly isChipAtEnd: boolean;
	isChipBefore: (value: string) => boolean;
	/** Lifts the tab at `point`. False when a tab is already lifted or `value` is not in the strip's order. */
	lift: (value: string, label: string, point: DragPoint) => boolean;
	follow: (point: DragPoint) => void;
	/** Moves the lifted tab to the slot under the pointer without focusing it. */
	drop: () => void;
	cancel: () => void;
}

export function provideTabsDrag(reorder: TabsReorderContext): TabsDragContext {
	let lifted = $state<string>();
	let liftedLabel = $state('');
	let ghostPoint = $state.raw<DragPoint>({ x: 0, y: 0 });
	let landingIndex = $state(0);

	const otherValues = $derived(reorder.order.filter((value) => value !== lifted));
	// A tab removed mid-drag can leave the pointer's index past the end of the strip.
	const slot = $derived(Math.min(landingIndex, otherValues.length));

	function isBefore(value: string, x: number) {
		const rect = reorder.findElement(value)?.getBoundingClientRect();
		return rect !== undefined && rect.left + rect.width / 2 < x;
	}

	function clear() {
		lifted = undefined;
		liftedLabel = '';
	}

	return setContext<TabsDragContext>(TABS_DRAG_KEY, {
		get lifted() {
			return lifted;
		},
		get label() {
			return liftedLabel;
		},
		get point() {
			return ghostPoint;
		},
		get isChipAtEnd() {
			return lifted !== undefined && slot === otherValues.length;
		},
		isChipBefore: (value) => lifted !== undefined && otherValues[slot] === value,
		lift: (value, label, point) => {
			if (lifted !== undefined || !reorder.order.includes(value)) return false;
			landingIndex = reorder.order.indexOf(value);
			liftedLabel = label;
			ghostPoint = point;
			lifted = value;
			return true;
		},
		follow: (point) => {
			if (lifted === undefined) return;
			ghostPoint = point;
			landingIndex = otherValues.filter((value) => isBefore(value, point.x)).length;
		},
		drop: () => {
			const value = lifted;
			const index = slot;
			clear();
			if (value !== undefined) reorder.move(value, index, { focus: false });
		},
		cancel: clear
	});
}

export function useTabsDrag(): TabsDragContext | undefined {
	return getContext<TabsDragContext | undefined>(TABS_DRAG_KEY);
}
