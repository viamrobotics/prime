import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { readBorderColor, resolveUtilityColor } from '../../../../test/computed-style.ts';
import { readOwner } from '../../../../test/readouts.ts';
import Textarea from '../Textarea.svelte';
import BoundTextarea from './fixtures/BoundTextarea.svelte';
import ControlledTextarea from './fixtures/ControlledTextarea.svelte';
import UndefinedTextarea from './fixtures/UndefinedTextarea.svelte';

function queryTextarea(container: Element) {
	return container.querySelector('textarea')!;
}

describe('Textarea', () => {
	it('renders one bare textarea wearing the input class', () => {
		const { container } = render(Textarea, { props: { 'aria-label': 'Notes' } });

		expect(container.children).toHaveLength(1);
		expect(queryTextarea(container).classList).toContain('input');
	});

	it('draws the shared focus ring on keyboard focus', async () => {
		const { container } = render(Textarea, { props: { 'aria-label': 'Notes' } });

		await userEvent.click(container);
		await userEvent.tab();

		const field = queryTextarea(container);
		expect(document.activeElement).toBe(field);
		expect(
			getComputedStyle(field).outlineStyle,
			'the keyboard-focused field draws an outline'
		).toBe('solid');

		expect(getComputedStyle(field).outlineWidth).toBe('2px');
		expect(getComputedStyle(field).outlineOffset).toBe('2px');
	});

	it.each([
		{ rows: undefined, shown: 3 },
		{ rows: 6, shown: 6 }
	])('rows $rows shows $shown rows', ({ rows, shown }) => {
		const { container } = render(Textarea, { props: { 'aria-label': 'Notes', rows } });

		expect(queryTextarea(container).rows).toBe(shown);
	});

	it('takes its width from a consumer class', () => {
		const { container } = render(Textarea, { props: { 'aria-label': 'Notes', class: 'w-64' } });

		expect(getComputedStyle(queryTextarea(container)).width).toBe('256px');
	});

	it('sizes to its content', () => {
		const { container } = render(Textarea, { props: { 'aria-label': 'Notes' } });

		expect(getComputedStyle(queryTextarea(container)).fieldSizing).toBe('content');
	});

	it('two-way: typing updates an owner that starts undefined, and clearing yields an empty string', async () => {
		const { container } = render(UndefinedTextarea);

		await userEvent.click(queryTextarea(container));
		await userEvent.keyboard('hi');
		expect(readOwner(container), 'after typing').toBe('"hi"');

		await userEvent.keyboard('{Backspace}{Backspace}');
		expect(readOwner(container), 'after clearing').toBe('""');
	});

	it('two-way: typing across lines writes the text with its line break to the owner', async () => {
		const { container } = render(BoundTextarea);

		await userEvent.click(queryTextarea(container));
		await userEvent.keyboard('a{Enter}b');

		expect(readOwner(container)).toBe('a\nb');
	});

	it.each([
		{ mode: 'accepts', accept: true, shown: 'hi' },
		{ mode: 'vetoes', accept: false, shown: '' }
	])('controlled: a function-binding setter $mode typing', async ({ accept, shown }) => {
		const { container } = render(ControlledTextarea, { props: { accept } });

		await userEvent.click(queryTextarea(container));
		await userEvent.keyboard('hi');

		expect(queryTextarea(container).value).toBe(shown);
		expect(readOwner(container)).toBe(shown);
	});

	it.each([
		{ prop: 'disabled', read: (element: HTMLTextAreaElement) => element.disabled },
		{ prop: 'readonly', read: (element: HTMLTextAreaElement) => element.readOnly },
		{ prop: 'required', read: (element: HTMLTextAreaElement) => element.required }
	])('$prop lands as a native attribute', ({ prop, read }) => {
		const { container } = render(BoundTextarea, { props: { [prop]: true } });

		expect(read(queryTextarea(container)), `native ${prop} attribute`).toBe(true);
	});

	it.each([
		{ state: 'error', dataState: 'error', invalid: 'true', border: 'border-danger-dark' },
		{ state: 'warn', dataState: 'warn', invalid: null, border: 'border-warning-dark' }
	] as const)(
		'state $state sets aria-invalid $invalid and paints the $border border',
		({ state, dataState, invalid, border }) => {
			const { container } = render(Textarea, { props: { 'aria-label': 'Notes', state } });

			expect(queryTextarea(container).getAttribute('data-field-state')).toBe(dataState);
			expect(queryTextarea(container).getAttribute('aria-invalid')).toBe(invalid);
			expect(readBorderColor(queryTextarea(container))).toBe(
				resolveUtilityColor(border, 'borderTopColor')
			);
		}
	);

	it('forwards native handlers such as oninput', async () => {
		let typed = '';
		const { container } = render(Textarea, {
			props: { 'aria-label': 'Notes', oninput: (event) => (typed = event.currentTarget.value) }
		});

		await userEvent.click(queryTextarea(container));
		await userEvent.keyboard('hi');

		expect(typed).toBe('hi');
	});
});
