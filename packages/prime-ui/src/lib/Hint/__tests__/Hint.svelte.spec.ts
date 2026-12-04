import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { createTextSnippet } from '../../../../test/snippets.ts';
import Hint from '../Hint.svelte';

function queryHint(container: Element) {
	return container.querySelector('p')!;
}

describe('Hint', () => {
	it('renders its content in a <p> carrying the given id', () => {
		const { container } = render(Hint, {
			props: { id: 'email-hint', children: createTextSnippet('We never share it') }
		});

		expect(queryHint(container).id).toBe('email-hint');
		expect(queryHint(container).textContent).toContain('We never share it');
	});

	it.each([
		{ state: 'error', color: 'text-danger-dark' },
		{ state: 'warn', color: 'text-warning-text' },
		{ state: 'info', color: 'text-info-dark' },
		{ state: 'none', color: 'text-subtle-1' }
	] as const)('colors the text $color for the $state state', ({ state, color }) => {
		const { container } = render(Hint, { props: { state, children: createTextSnippet('hint') } });

		expect(readTextColor(queryHint(container))).toBe(resolveUtilityColor(color, 'color'));
	});

	it('dims the text over the state color when disabled', () => {
		document.documentElement.classList.add('dark');
		try {
			const { container } = render(Hint, {
				props: { disabled: true, state: 'error', children: createTextSnippet('hint') }
			});

			expect(readTextColor(queryHint(container))).toBe(
				resolveUtilityColor('text-disabled-dark', 'color')
			);

			expect(readTextColor(queryHint(container))).not.toBe(
				resolveUtilityColor('text-disabled', 'color')
			);
		} finally {
			document.documentElement.classList.remove('dark');
		}
	});
});
