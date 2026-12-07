export const LAYER_SWITCH_KEY = 'F6';

const KEY_CONTROLS = 'input, select, textarea, [contenteditable]';

/** An arrow or F6 inside a control that reads it, such as a text field, is the control's. */
export function isInKeyControl(target: EventTarget | null): boolean {
	return target instanceof Element && target.closest(KEY_CONTROLS) !== null;
}
