import type { Snippet } from 'svelte';
import type { Booleanish, ClassValue } from 'svelte/elements';

import type { AccessibleName as PrimeAccessibleName } from '@viamrobotics/prime-ui';

/** The props `Select` and `MultiSelect` take when they hold `Select.*` parts as children. */
export interface ComposedSelectProps {
	/** The `Select.*` parts. Without them the select renders its own trigger and list from `items`. */
	children: Snippet;
	placeholder?: never;
	label?: never;
	hint?: never;
	'aria-label'?: never;
	'aria-labelledby'?: never;
	'aria-disabled'?: never;
	'aria-describedby'?: never;
	class?: never;
}

/** The props `Select` and `MultiSelect` take when they render their own trigger and list. */
export interface ChildlessSelectProps {
	children?: never;

	/** Text the trigger shows while nothing is selected. Only without `children`. */
	placeholder?: string;

	/**
	 * Visible label, rendered before the trigger in the row `NumberField` uses, and the trigger's
	 * accessible name. Only without `children`.
	 */
	label?: string;

	/** Accessible name for the trigger when there is no visible `label`. Only without `children`. */
	'aria-label'?: string;

	/** Id of the element that names the trigger. Only without `children`. */
	'aria-labelledby'?: string;

	/**
	 * Help text, shown in a tooltip from an info button beside the label or the trigger, and the
	 * trigger's accessible description. Without a visible `label` the button is named from
	 * `aria-label`, so it needs one. Only without `children`.
	 */
	hint?: string;

	/**
	 * Holds the trigger back while it stays focusable: it opens on no click or key. Pair it with
	 * `aria-describedby` to say why. Only without `children`.
	 */
	'aria-disabled'?: Booleanish;

	/** Ids of elements that describe the trigger, listed after the hint's. Only without `children`. */
	'aria-describedby'?: string;

	/** Classes for the trigger, which fills its container's width. Only without `children`. */
	class?: ClassValue;
}

/**
 * One way to name the trigger. A hint sits beside the visible label, or is named from `aria-label`,
 * so `aria-labelledby` cannot take one.
 */
export type SelectName =
	| Extract<PrimeAccessibleName, { label: string }>
	| Extract<PrimeAccessibleName, { 'aria-label': string }>
	| (Extract<PrimeAccessibleName, { 'aria-labelledby': string }> & { hint?: undefined });
