import type { Snippet } from 'svelte';

/**
 * The name a component requires, given exactly one way: a `label` the component renders or
 * applies, an `aria-label`, or `aria-labelledby` naming the id of a visible element.
 */
export type AccessibleName =
	| { label: string; 'aria-label'?: undefined; 'aria-labelledby'?: undefined }
	| { label?: undefined; 'aria-label': string; 'aria-labelledby'?: undefined }
	| { label?: undefined; 'aria-label'?: undefined; 'aria-labelledby': string };

/**
 * The name a close button takes: exactly one `AccessibleName` form when it has no children, or
 * any of `label`, `aria-label`, and `aria-labelledby`, all optional, when children are given.
 */
export type CloseName =
	| ({ children?: undefined } & AccessibleName)
	| {
			children: Snippet;
			label?: string;
			'aria-label'?: string;
			'aria-labelledby'?: string;
	  };
