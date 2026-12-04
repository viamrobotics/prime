import { describe, expect, it } from 'vitest';

import { buildPortalProps } from '../portal.ts';

describe('buildPortalProps', () => {
	it.each([
		{ portal: undefined, expected: { disabled: false } },
		{ portal: true, expected: { disabled: false } },
		{ portal: false, expected: { disabled: true } },
		{ portal: '#overlays', expected: { disabled: false, to: '#overlays' } }
	])('translates $portal to $expected', ({ portal, expected }) => {
		expect(buildPortalProps(portal)).toEqual(expected);
	});

	it('passes an element through as the target', () => {
		const element = {} as Element;

		expect(buildPortalProps(element).to).toBe(element);
	});
});
