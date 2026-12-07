import type { AccessibleName as PrimeAccessibleName } from '@viamrobotics/prime-ui';

/**
 * prime-ui's `AccessibleName`, with `hint` allowed only on the `label` branch, since a hint sits
 * beside the visible label.
 */
export type AccessibleName =
	| Extract<PrimeAccessibleName, { label: string }>
	| (Exclude<PrimeAccessibleName, { label: string }> & { hint?: undefined });
