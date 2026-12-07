export const REORDER_SHORTCUTS = 'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight';
const REORDER_STEP_BY_ARROW = new Map([
	['ArrowLeft', -1],
	['ArrowRight', 1]
]);

/**
 * The tab index a key selects among `count` tabs. The arrows wrap around. `undefined` for other
 * keys.
 */
export function findTargetIndex(key: string, index: number, count: number) {
	switch (key) {
		case 'ArrowRight':
			return (index + 1) % count;
		case 'ArrowLeft':
			return (index - 1 + count) % count;
		case 'Home':
			return 0;
		case 'End':
			return count - 1;
		default:
			return undefined;
	}
}

/** -1 or 1 for Alt+Shift with ArrowLeft or ArrowRight and no Ctrl or Meta, `undefined` otherwise. */
export function findReorderStep(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey' | 'ctrlKey' | 'metaKey'>
) {
	if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return undefined;
	return REORDER_STEP_BY_ARROW.get(event.key);
}
