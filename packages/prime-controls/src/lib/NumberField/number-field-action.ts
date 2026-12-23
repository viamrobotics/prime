import type { IconType } from '@viamrobotics/prime-ui';

/** An icon button joined to a field's frame, such as a reset button, with optional visible text. */
export interface NumberFieldAction {
	/** An SVG path string, such as an `@mdi/js` export, or a Svelte icon component. */
	icon: IconType;

	/**
	 * The button's accessible name, also shown in its tooltip. With `text`, it must contain that text
	 * word for word, such as `Reset to 90°` for `90°`, so a voice-control user can say what they see
	 * (WCAG 2.5.3).
	 */
	label: string;

	/**
	 * Visible text drawn after the icon, such as the value a reset button writes. It does not name
	 * the button. Without it the button is a square icon button.
	 */
	text?: string;

	/**
	 * The longest `text` the button shows. The button holds its width, so a changing `text` does not
	 * move the row. A longer `text` widens the button. It does nothing without `text`.
	 */
	longestText?: string;

	/** Runs on a click, unless the action or its field is disabled. */
	onclick: (event: MouseEvent) => void;

	/**
	 * Dim the button and ignore clicks. It stays visible and focusable, so its tooltip still
	 * explains it, and carries `aria-disabled`. A disabled field disables its action too.
	 */
	disabled?: boolean;
}
