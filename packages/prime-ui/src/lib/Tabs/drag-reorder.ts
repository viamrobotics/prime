import { tick } from 'svelte';

import type { DragPoint, TabsDragContext } from './useTabsDrag.svelte.ts';

import { findInteractiveDescendant } from '../interactive-descendant.ts';
import { readLabel } from './useTabsReorder.svelte.ts';

const DRAG_START_THRESHOLD_PX = 4;

const HOLD_TO_DRAG_MS = 250;

const EDGE_SCROLL_ZONE_PX = 24;

const EDGE_SCROLL_STEP_PX = 6;

// `canceled` is an Escape that ended the press while the pointer is still down.
type Stage = 'held' | 'armed' | 'dragging' | 'canceled';

/**
 * Lets the pointer drag `trigger` to a new place in its strip. A drag starts once the pointer
 * moves 4px, and a touch must first hold for 250ms. Escape cancels, and a press on a control
 * inside the tab is ignored.
 *
 * @returns A cleanup that removes the listeners and abandons a press in progress.
 */
export function watchTabDrag(
	trigger: HTMLElement,
	value: string,
	drag: TabsDragContext
): () => void {
	let stage: Stage | undefined;
	let pointerId = 0;
	let pressTarget: EventTarget | null = null;
	let origin: DragPoint = { x: 0, y: 0 };
	let latest: DragPoint = origin;
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let stopFollowing: (() => void) | undefined;
	let shouldSwallowClick = false;

	const clicks = createClickSwallower();
	const edgeScroller = createEdgeScroller(trigger, drag, () => latest);
	const focus = createFocusRestorer(trigger);

	function endPress() {
		clearTimeout(holdTimer);
		edgeScroller.stop();
		stopFollowing?.();
		stopFollowing = undefined;
		stage = undefined;
		pressTarget = null;
		if (shouldSwallowClick) clicks.swallowNext();
		shouldSwallowClick = false;
	}

	function cancelDrag() {
		edgeScroller.stop();
		if (drag.lifted === value) drag.cancel();
		focus.restore();
	}

	function abandonPress() {
		shouldSwallowClick = false;
		cancelDrag();
		endPress();
	}

	// A touch press captures its target, and hiding the lifted tab would lose the rest of the touch.
	function releasePressCapture() {
		if (pressTarget instanceof Element && pressTarget.hasPointerCapture(pointerId)) {
			pressTarget.releasePointerCapture(pointerId);
		}
	}

	function startDrag() {
		if (!drag.lift(value, readVisibleLabel(trigger), latest)) {
			abandonPress();
			return;
		}

		focus.remember();
		stage = 'dragging';
		shouldSwallowClick = true;
		releasePressCapture();
		drag.follow(latest);
		edgeScroller.start();
	}

	function onpointermove(event: PointerEvent) {
		if (event.pointerId !== pointerId) return;
		latest = readPoint(event);
		if (stage === 'dragging') {
			drag.follow(latest);
			return;
		}

		if (stage !== 'held' && stage !== 'armed') return;
		const distance = Math.hypot(latest.x - origin.x, latest.y - origin.y);
		if (distance < DRAG_START_THRESHOLD_PX) return;
		// A touch that travels before the hold is scrolling the strip.
		if (stage === 'held') {
			abandonPress();
			return;
		}

		startDrag();
	}

	function onpointerup(event: PointerEvent) {
		if (event.pointerId !== pointerId) return;
		if (stage === 'dragging') {
			edgeScroller.stop();
			drag.follow(readPoint(event));
			drag.drop();
			focus.restore();
		}

		endPress();
	}

	function onpointercancel(event: PointerEvent) {
		if (event.pointerId === pointerId) abandonPress();
	}

	function onblur(event: FocusEvent) {
		// Capture on the window also sees the blur of every element inside it.
		if (event.target === window) abandonPress();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		// Consumed only mid-drag, so an enclosing dialog does not close along with the drag.
		if (stage === 'dragging') {
			event.preventDefault();
			event.stopPropagation();
		}

		clearTimeout(holdTimer);
		cancelDrag();
		stage = 'canceled';
	}

	function ontouchmove(event: TouchEvent) {
		if (stage === 'armed' || stage === 'dragging' || stage === 'canceled') event.preventDefault();
	}

	// Attached synchronously, since `on` from svelte/events would miss a move dispatched in the same task.
	function followPress() {
		const controller = new AbortController();
		const options = { capture: true, signal: controller.signal };
		window.addEventListener('pointermove', onpointermove, options);
		window.addEventListener('pointerup', onpointerup, options);
		window.addEventListener('pointercancel', onpointercancel, options);
		window.addEventListener('keydown', onkeydown, options);
		window.addEventListener('blur', onblur, options);
		window.addEventListener('selectstart', veto, options);
		trigger.addEventListener('dragstart', veto, options);
		return () => controller.abort();
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0 || !event.isPrimary || stage !== undefined) return;
		if (drag.lifted !== undefined || findInteractiveDescendant(event.target, trigger) !== null)
			return;

		stopFollowing = followPress();
		pointerId = event.pointerId;
		pressTarget = event.target;
		origin = readPoint(event);
		latest = origin;
		shouldSwallowClick = false;

		if (event.pointerType !== 'touch') {
			stage = 'armed';
			return;
		}

		stage = 'held';
		holdTimer = setTimeout(() => (stage = 'armed'), HOLD_TO_DRAG_MS);
	}

	// Registered for the trigger's lifetime rather than at the hold, so the browser treats every touch here as cancelable.
	const listeners = new AbortController();
	trigger.addEventListener('pointerdown', onpointerdown, { signal: listeners.signal });
	trigger.addEventListener('touchmove', ontouchmove, {
		passive: false,
		signal: listeners.signal
	});

	return () => {
		listeners.abort();
		abandonPress();
		clicks.stop();
	};
}

function readPoint({ clientX, clientY }: PointerEvent): DragPoint {
	return { x: clientX, y: clientY };
}

function veto(event: Event) {
	event.preventDefault();
}

function readVisibleLabel(trigger: HTMLElement) {
	return trigger.querySelector('[data-tab-label]')?.textContent?.trim() || readLabel(trigger);
}

function computeEdgeScrollStep(list: HTMLElement, x: number) {
	if (list.scrollWidth <= list.clientWidth) return 0;
	const { left, right } = list.getBoundingClientRect();
	if (x < left + EDGE_SCROLL_ZONE_PX) return -EDGE_SCROLL_STEP_PX;
	if (x > right - EDGE_SCROLL_ZONE_PX) return EDGE_SCROLL_STEP_PX;
	return 0;
}

// The click lands on whatever sits under the release, since the lifted tab is hidden, so it is caught on the window.
function createClickSwallower() {
	let stopSwallowing: (() => void) | undefined;
	function stop() {
		stopSwallowing?.();
		stopSwallowing = undefined;
	}

	function swallowNext() {
		stop();
		const controller = new AbortController();
		window.addEventListener(
			'click',
			(event) => {
				event.preventDefault();
				event.stopPropagation();
			},
			{ capture: true, once: true, signal: controller.signal }
		);

		// The click follows the release in the same task, so a release with no click must not swallow a later one.
		const expiry = setTimeout(() => controller.abort());
		stopSwallowing = () => {
			clearTimeout(expiry);
			controller.abort();
		};
	}

	return { swallowNext, stop };
}

function createEdgeScroller(trigger: HTMLElement, drag: TabsDragContext, pointer: () => DragPoint) {
	let frame: number | undefined;
	function stop() {
		if (frame !== undefined) cancelAnimationFrame(frame);
		frame = undefined;
	}

	function scrollFrame() {
		frame = requestAnimationFrame(scrollFrame);
		const list = trigger.parentElement;
		if (!list) return;
		const step = computeEdgeScrollStep(list, pointer().x);
		if (step === 0) return;
		list.scrollLeft += step;
		drag.follow(pointer());
	}

	function start() {
		stop();
		scrollFrame();
	}

	return { start, stop };
}

// Hiding the lifted tab drops its focus, so the tab takes it back once the strip settles.
function createFocusRestorer(element: HTMLElement) {
	let hadFocus = false;
	function remember() {
		hadFocus = document.activeElement === element;
	}

	function restore() {
		if (!hadFocus) return;
		hadFocus = false;
		void tick().then(() => {
			const active = document.activeElement;
			if (element.isConnected && (active === null || active === document.body)) element.focus();
		});
	}

	return { remember, restore };
}
