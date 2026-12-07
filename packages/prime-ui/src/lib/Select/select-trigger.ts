const OPENING_KEYS = new Set([
	'Enter',
	' ',
	'ArrowUp',
	'ArrowDown',
	'Home',
	'End',
	'PageUp',
	'PageDown'
]);

/**
 * Whether a keypress would open the select or run its typeahead: a key bits-ui opens or
 * selects on, or a lone printable character. Escape, Tab, F-keys, and Ctrl, Meta, or Alt
 * shortcuts return false.
 */
export function isOpeningKeypress(event: KeyboardEvent) {
	if (OPENING_KEYS.has(event.key)) return true;
	return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}
