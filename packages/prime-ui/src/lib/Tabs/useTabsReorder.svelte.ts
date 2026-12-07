import { getContext, setContext, tick } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

import { formatClosedMessage } from './close.ts';
import { moveTo, formatReorderedMessage, isSameOrder } from './reorder.ts';

const TABS_REORDER_KEY = Symbol('TabsReorder');

export interface TabsReorderContext {
	readonly reorderable: boolean;
	readonly closable: boolean;
	/** The bound `order`, or the triggers' registration order while it is unset. */
	readonly order: readonly string[];
	readonly announcement: string;
	/** Registers the tab's element, which a move focuses and reads the tab's name from. Returns the cleanup. */
	track: (value: string, element: HTMLElement) => () => void;
	findElement: (value: string) => HTMLElement | undefined;
	/**
	 * Moves the tab to `index` (0-based) in `order`, then announces it and, when `focus` is set,
	 * focuses it. `order` is read back after the write, so a function binding that refuses leaves
	 * focus and the announcement alone.
	 */
	move: (value: string, index: number, options: { focus: boolean }) => void;
	/**
	 * Writes `order` without the tab, then announces the close and, if the tab held focus, focuses
	 * the selected tab. A refused write is read back the same way as a move.
	 */
	close: (value: string) => void;
}

interface TabsReorderOptions {
	reorderable: () => boolean;
	closable: () => boolean;
	registered: () => readonly string[];
	selected: () => string | undefined;
	order: { get: () => string[] | undefined; set: (next: string[]) => void };
}

/** A tab's accessible name: its `aria-labelledby` text, else its `aria-label`, else its own text. `''` without an element. */
export function readLabel(element: HTMLElement | undefined) {
	if (!element) return '';
	const labelledBy = element.getAttribute('aria-labelledby');
	if (labelledBy) {
		const text = labelledBy
			.split(/\s+/)
			.map((id) => element.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
			.filter(Boolean)
			.join(' ');

		if (text) return text;
	}

	return element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
}

export function provideTabsReorder(options: TabsReorderOptions): TabsReorderContext {
	const elements = new SvelteMap<string, HTMLElement>();
	let announcement = $state('');

	function order() {
		return options.order.get() ?? [...options.registered()];
	}

	// A live region ignores a text it already holds, so a repeated message gains a trailing no-break space.
	function announce(message: string) {
		announcement = message === announcement ? `${message}\u00a0` : message;
	}

	function focusSelected() {
		const selected = options.selected();
		if (selected !== undefined) elements.get(selected)?.focus();
	}

	return setContext<TabsReorderContext>(TABS_REORDER_KEY, {
		get reorderable() {
			return options.reorderable();
		},
		get closable() {
			return options.closable();
		},
		get order() {
			return order();
		},
		get announcement() {
			return announcement;
		},
		track: (value, element) => {
			elements.set(value, element);
			return () => {
				if (elements.get(value) === element) elements.delete(value);
			};
		},
		findElement: (value) => elements.get(value),
		move: (value, index, { focus }) => {
			const before = order();
			const next = moveTo(before, value, index);
			if (!next) return;
			options.order.set(next);
			const after = order();
			if (isSameOrder(before, after) || !after.includes(value)) return;
			const message = formatReorderedMessage(
				readLabel(elements.get(value)),
				after.indexOf(value) + 1,
				after.length
			);

			void tick().then(() => {
				if (focus) elements.get(value)?.focus();
				announce(message);
			});
		},
		close: (value) => {
			const before = order();
			if (!before.includes(value)) return;
			const element = elements.get(value);
			const message = formatClosedMessage(readLabel(element));
			const hadFocus = element?.contains(element.ownerDocument.activeElement) ?? false;
			options.order.set(before.filter((existing) => existing !== value));
			if (order().includes(value)) return;
			void tick().then(() => {
				if (hadFocus) focusSelected();
				announce(message);
			});
		}
	});
}

export function useTabsReorder(): TabsReorderContext | undefined {
	return getContext<TabsReorderContext | undefined>(TABS_REORDER_KEY);
}
