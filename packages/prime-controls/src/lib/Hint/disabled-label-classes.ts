/**
 * The classes that dim a visible label with its control. A label dims when its own control has
 * `disabled` and when it sits inside a disabled `fieldset`, which disables the control without
 * setting `disabled` on it, so the second case reads the ancestor from CSS.
 */
export function buildDisabledLabelClasses(disabled: boolean | undefined) {
	return ['in-disabled:text-disabled-dark', disabled && 'text-disabled-dark'];
}
