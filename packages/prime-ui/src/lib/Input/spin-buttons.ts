import { mdiMenuDown, mdiMenuUp } from '@mdi/js';

export const HOLD_DELAY_MS = 400;
export const REPEAT_INTERVAL_MS = 60;
export const BUTTONS: { direction: Direction; icon: string }[] = [
	{ direction: 'up', icon: mdiMenuUp },
	{ direction: 'down', icon: mdiMenuDown }
];

export type Direction = 'up' | 'down';

export function queryInput(button: HTMLButtonElement) {
	return button
		.closest('[data-number-stepper]')
		?.parentElement?.querySelector<HTMLInputElement>(':scope > input[type="number"]');
}

export function isLocked(input: HTMLInputElement) {
	return input.matches(':disabled') || input.readOnly;
}

/**
 * Steps the input once, as a native spin button does, and fires `input` and `change` only when
 * the value moved. Does nothing on a disabled or readonly input.
 */
export function spin(input: HTMLInputElement, direction: Direction) {
	if (isLocked(input)) return;
	const before = input.value;
	stepOnce(input, direction);
	if (input.value === before) return;
	input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

function stepOnce(input: HTMLInputElement, direction: Direction) {
	const step = input.getAttribute('step');
	// `stepUp` throws under `step="any"`, where a native spin button steps by the default step of 1.
	const isAnyStep = step?.toLowerCase() === 'any';
	if (isAnyStep) input.removeAttribute('step');
	try {
		if (direction === 'up') input.stepUp();
		else input.stepDown();
	} finally {
		if (isAnyStep) input.setAttribute('step', step);
	}
}
