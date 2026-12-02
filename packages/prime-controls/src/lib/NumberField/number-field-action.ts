import type { IconType } from '@viamrobotics/prime-ui';

/** An icon button joined to a field's frame, such as a reset button. */
export interface NumberFieldAction {
	/** An SVG path string, such as an `@mdi/js` export, or a Svelte icon component. */
	icon: IconType;

	/** The button's accessible name, also shown in its tooltip. */
	label: string;

	/** Runs on a click, unless the action or its field is disabled. */
	onclick: (event: MouseEvent) => void;

	/**
	 * Dim the button and ignore clicks. It stays visible and focusable, so its tooltip still
	 * explains it, and carries `aria-disabled`. A disabled field disables its action too.
	 */
	disabled?: boolean;
}
