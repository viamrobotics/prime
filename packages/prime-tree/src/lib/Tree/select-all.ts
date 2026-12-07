/** Ctrl+A or Cmd+A without Alt or Shift, not already prevented, and not typed into an editable field. */
export function isSelectAllKey(event: KeyboardEvent): boolean {
	if (event.defaultPrevented || event.altKey || event.shiftKey) return false;
	if (!event.ctrlKey && !event.metaKey) return false;
	return event.key.toLowerCase() === 'a' && !isEditable(event.target);
}

function isEditable(target: EventTarget | null): boolean {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable || target.closest('input, textarea, select') !== null)
	);
}
