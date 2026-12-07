export const CLOSE_KEYSHORTCUT = 'Delete';

/** Whether the key is Delete with no modifier held. */
export function isCloseKey(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'shiftKey' | 'ctrlKey' | 'metaKey'>
): boolean {
	return (
		event.key === CLOSE_KEYSHORTCUT &&
		!event.altKey &&
		!event.shiftKey &&
		!event.ctrlKey &&
		!event.metaKey
	);
}

export function formatClosedMessage(label: string): string {
	return `${label} closed.`;
}
