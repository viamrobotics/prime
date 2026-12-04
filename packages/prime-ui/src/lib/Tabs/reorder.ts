const STEP_BY_ARROW: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export const REORDER_KEYSHORTCUTS = 'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight';

export function readReorderStep(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey' | 'ctrlKey' | 'metaKey'>
): number | undefined {
	if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return undefined;
	return STEP_BY_ARROW[event.key];
}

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

export function formatReorderedMessage(label: string, position: number, total: number): string {
	return `${label} moved to position ${position} of ${total}.`;
}
