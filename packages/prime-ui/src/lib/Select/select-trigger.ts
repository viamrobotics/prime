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

// The keys bits-ui opens or selects on, and a lone printable character, which is typeahead.
// Escape, Tab, F-keys, and Ctrl, Meta, or Alt shortcuts pass through.
export function isOpeningKeypress(event: KeyboardEvent) {
	if (OPENING_KEYS.has(event.key)) return true;
	return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}
