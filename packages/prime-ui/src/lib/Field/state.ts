import { mdiAlert, mdiAlertCircle, mdiInformation } from '@mdi/js';

/** The four `FieldState` values by name, for a comparison without a string literal. */
export const FieldStates = {
	None: 'none',
	Info: 'info',
	Warn: 'warn',
	Error: 'error'
} as const;

/**
 * Type guards for a `FieldState`. Each narrows the value it is given to that one state, so a
 * lookup keyed by state (such as `STATE_ICONS`) needs no cast after the check. `isNone` also
 * accepts `undefined`, which every part treats as `none`.
 */
export const fieldState = {
	isNone: (state: FieldState | undefined): state is typeof FieldStates.None | undefined =>
		state === undefined || state === FieldStates.None,
	isInfo: (state: FieldState | undefined): state is typeof FieldStates.Info =>
		state === FieldStates.Info,
	isWarn: (state: FieldState | undefined): state is typeof FieldStates.Warn =>
		state === FieldStates.Warn,
	isError: (state: FieldState | undefined): state is typeof FieldStates.Error =>
		state === FieldStates.Error
};

export const STATE_ICONS = {
	info: { icon: mdiInformation, class: 'text-info-dark' },
	warn: { icon: mdiAlert, class: 'text-warning-dark' },
	error: { icon: mdiAlertCircle, class: 'text-danger-dark' }
} as const;

/** Contextual state a `Field` shares with its control, hints, and state icon. */
export type FieldState = (typeof FieldStates)[keyof typeof FieldStates];
