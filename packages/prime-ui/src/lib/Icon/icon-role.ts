import type { SVGAttributes } from 'svelte/elements';

export function resolveIconRole(attributes: SVGAttributes<SVGElement>) {
	return attributes['aria-label'] || attributes['aria-labelledby']
		? { role: 'img' as const, 'aria-hidden': undefined }
		: { role: undefined, 'aria-hidden': true as const };
}
