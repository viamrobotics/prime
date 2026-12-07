/**
 * An `onOpenAutoFocus` handler that focuses the calendar's focused day without scrolling. bits-ui
 * focuses it with a bare `focus()` before the panel is positioned, which scrolls the page.
 */
export function focusDayWithoutScrolling(event: Event) {
	const focusedDay = document.querySelector<HTMLElement>('[data-bits-day][data-focused]');
	if (!focusedDay) return;

	event.preventDefault();
	focusedDay.focus({ preventScroll: true });
}
