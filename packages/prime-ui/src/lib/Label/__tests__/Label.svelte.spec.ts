import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { createTextSnippet } from '../../../../test/snippets.ts';
import Label from '../Label.svelte';

function queryLabel(container: Element) {
	return container.querySelector('label')!;
}

describe('Label', () => {
	it('renders a native <label> whose `for` points at the given id', () => {
		const { container } = render(Label, {
			props: { for: 'email', children: createTextSnippet('Email') }
		});

		expect(container.firstElementChild?.tagName).toBe('LABEL');
		expect(queryLabel(container).htmlFor).toBe('email');
		expect(queryLabel(container).textContent).toContain('Email');
	});

	it.each([
		{ required: undefined, indicator: undefined, suffix: '' },
		{ required: true, indicator: undefined, suffix: '*' },
		{ required: true, indicator: createTextSnippet('(req)'), suffix: '(req)' },
		{ required: undefined, indicator: createTextSnippet('(req)'), suffix: '' }
	])(
		'renders "$suffix" after the text for required=$required with a custom indicator=$indicator',
		({ required, indicator, suffix }) => {
			const { container } = render(Label, {
				props: { required, indicator, children: createTextSnippet('Name') }
			});

			expect(queryLabel(container).textContent?.replace('Name', '').trim()).toBe(suffix);
		}
	);

	it('hides the asterisk from the accessible name', () => {
		const { container } = render(Label, {
			props: { required: true, children: createTextSnippet('Name') }
		});

		expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('*');
	});

	it('shows the not-allowed cursor when disabled', () => {
		const { container } = render(Label, {
			props: { disabled: true, children: createTextSnippet('Name') }
		});

		expect(getComputedStyle(queryLabel(container)).cursor).toBe('not-allowed');
	});

	it('dims the text to the disabled color when disabled', () => {
		document.documentElement.classList.add('dark');
		try {
			const { container } = render(Label, {
				props: { disabled: true, children: createTextSnippet('Name') }
			});

			expect(readTextColor(queryLabel(container))).toBe(
				resolveUtilityColor('text-disabled-dark', 'color')
			);
		} finally {
			document.documentElement.classList.remove('dark');
		}
	});
});
