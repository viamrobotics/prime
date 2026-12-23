export const PLACEMENT_CLASSES = {
	outside: {
		root: 'field-row',
		label: '',
		group: 'min-w-0 flex-1 input-compact'
	},
	inset: {
		root: 'relative isolate flex items-center',
		label: 'absolute top-1/2 left-px z-10 h-6 -translate-y-1/2 justify-center',
		// `input-compact` sets its padding on a doubled class, which outranks a plain `pl-*` utility.
		group: 'min-w-0 flex-1 input-compact pl-7!'
	}
} as const;

/** The value room, in characters, of a field that lacks `min` or `max`. */
export const DEFAULT_VALUE_CHARACTERS = 6;
/**
 * Room past a value's characters for the caret, and for digits that render wider than `1ch`, which
 * whole-pixel glyph advances on Linux make them.
 */
export const CARET_ROOM_PX = 2;
/**
 * Frame classes that set `--number-field-stepper-room` to the 12 px the stepper takes, 8 px and a
 * flex gap, while its arrows are hidden, and to 0 while they show. The input asks for that much
 * more width, so a field sized by its content is as wide with the arrows as without.
 */
export const STEPPER_ROOM_CLASSES = [
	'[--number-field-stepper-room:--spacing(3)]',
	'focus-within:[--number-field-stepper-room:0px] hover:[--number-field-stepper-room:0px] pointer-coarse:[--number-field-stepper-room:0px]',
	'has-[>input:disabled]:[--number-field-stepper-room:--spacing(3)] has-[>input[readonly]]:[--number-field-stepper-room:--spacing(3)]'
];
export const SCRUB_THRESHOLD_PX = 4;
export const STEP_KEYS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };

/**
 * Cancels the next click on `label`, such as the one that follows the release ending a scrub. A
 * click that has not arrived when a zero-delay timeout fires is left alone.
 */
export function swallowNextClick(label: HTMLLabelElement) {
	const controller = new AbortController();
	label.addEventListener(
		'click',
		(event) => {
			event.preventDefault();
			event.stopPropagation();
		},
		{ capture: true, once: true, signal: controller.signal }
	);

	// The click follows the release in the same task, so one that never comes must not swallow a later click.
	setTimeout(() => controller.abort());
}
