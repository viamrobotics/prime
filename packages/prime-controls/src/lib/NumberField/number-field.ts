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

export const DEFAULT_VALUE_CHARACTERS = 6;
export const SCRUB_THRESHOLD_PX = 4;
export const STEP_KEYS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };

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
