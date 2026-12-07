const STEP_BY_ARROW: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export const REORDER_KEYSHORTCUTS = 'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight';

/** The step a key moves a tab: -1 for Alt+Shift+ArrowLeft, 1 for Alt+Shift+ArrowRight, `undefined` for any other key or with Ctrl or Meta held. */
export function readReorderStep(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey' | 'ctrlKey' | 'metaKey'>
): number | undefined {
	if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return undefined;
	return STEP_BY_ARROW[event.key];
}

/**
 * Moves `value` to `index` (0-based) in `order`.
 *
 * @returns A new array, or `undefined` when `value` is missing, `index` is out of range, or
 * `value` is already there.
 */
export function moveTo(
	order: readonly string[],
	value: string,
	index: number
): string[] | undefined {
	const from = order.indexOf(value);
	if (from < 0 || index < 0 || index >= order.length || index === from) return undefined;
	const next = order.filter((existing) => existing !== value);
	next.splice(index, 0, value);
	return next;
}

export function isSameOrder(previous: readonly string[], next: readonly string[]): boolean {
	return previous.length === next.length && previous.every((value, index) => value === next[index]);
}

/** The announcement for a moved tab. `position` is 1-based. */
export function formatReorderedMessage(label: string, position: number, total: number): string {
	return `${label} moved to position ${position} of ${total}.`;
}
