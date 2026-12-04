import type { Component } from 'svelte';

export const ICON_SIZES = {
	xs: 'size-3',
	sm: 'size-3.5',
	base: 'size-4',
	lg: 'size-5',
	xl: 'size-6',
	'2xl': 'size-7',
	'3xl': 'size-8',
	'4xl': 'size-9'
} as const;

/**
 * What `Icon`'s `icon` prop accepts: an SVG path (`d` attribute on a 24×24 viewBox) such as an
 * `@mdi/js` export, or a Svelte icon component. Both tree-shake to only what the consumer imports.
 */
export type IconType = Component | string;

/** A size token for `Icon`'s `size` prop, `xs` through `4xl`. */
export type IconSize = keyof typeof ICON_SIZES;
