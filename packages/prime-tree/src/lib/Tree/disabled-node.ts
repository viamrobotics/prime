/**
 * Adds `data-disabled` when `disabled`. zag reads `disabled` off the node object, so a node
 * disabled through `isDisabled` alone gets its state here.
 */
export function markDisabled<TProps extends object>(props: TProps, disabled: boolean): TProps {
	if (!disabled) return props;
	return { ...props, 'data-disabled': '' };
}

/** When `disabled`, adds `data-disabled` and `aria-disabled`, and removes `aria-selected`. */
export function disableRow<TProps extends object>(props: TProps, disabled: boolean): TProps {
	if (!disabled) return props;
	return { ...markDisabled(props, disabled), 'aria-disabled': 'true', 'aria-selected': undefined };
}

/**
 * When `disabled`, applies `disableRow`, removes `onclick`, and swallows Enter and Space. The
 * replacement `onkeydown` drops any handler already in `props`.
 */
export function disableActivation<TProps extends object>(props: TProps, disabled: boolean): TProps {
	if (!disabled) return props;
	return { ...disableRow(props, disabled), onclick: undefined, onkeydown: ignoreActivation };
}

function ignoreActivation(event: KeyboardEvent): void {
	if (event.key !== 'Enter' && event.key !== ' ') return;
	event.preventDefault();
	event.stopPropagation();
}
