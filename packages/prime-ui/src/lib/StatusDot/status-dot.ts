export const STATE_CLASSES: Record<StatusDotState, string> = {
	info: 'status-dot-info',
	warning: 'status-dot-warning',
	success: 'status-dot-success',
	danger: 'status-dot-danger',
	disabled: 'status-dot-disabled'
};

/** The meaning a `StatusDot` shows, as a color. Leave it out for the gray dot. */
export type StatusDotState = 'info' | 'warning' | 'success' | 'danger' | 'disabled';

/** `solid` fills the dot. `hollow` draws a ring in the state's color with no fill. */
export type StatusDotVariant = 'solid' | 'hollow';
