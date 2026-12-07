import type { SVGAttributes } from 'svelte/elements';

/** Exposes the icon as `role="img"` when it has an `aria-label` or `aria-labelledby`, and hides it from assistive technology otherwise. */
export function resolveIconRole(attributes: SVGAttributes<SVGElement>) {
	return attributes['aria-label'] || attributes['aria-labelledby']
		? { role: 'img' as const, 'aria-hidden': undefined }
		: { role: undefined, 'aria-hidden': true as const };
}
