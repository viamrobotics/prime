import { describe, expect, it, onTestFinished } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	readBorderColor,
	resolveUtilityColor
} from '../../../../test/computed-style.ts';
import { queryInput } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import Input from '../Input.svelte';
import BoundInput from './fixtures/BoundInput.svelte';
import ControlledInput from './fixtures/ControlledInput.svelte';
import UndefinedInput from './fixtures/UndefinedInput.svelte';

describe('Input', () => {
	it('renders one bare input wearing the input class and carrying the native attributes and value', () => {
		const { container } = render(Input, {
			props: {
				'aria-label': 'Name',
				type: 'email',
				placeholder: 'you@viam.com',
				value: 'hi@viam.com'
			}
		});

		expect(container.children).toHaveLength(1);
		expect(queryInput(container).classList).toContain('input');
		expect(queryInput(container).type).toBe('email');
		expect(queryInput(container).placeholder).toBe('you@viam.com');
		expect(queryInput(container).value).toBe('hi@viam.com');
	});

	it('draws the shared focus ring on keyboard focus', async () => {
		const { container } = render(Input, { props: { 'aria-label': 'Name' } });

		await userEvent.click(container);
		await userEvent.tab();

		const field = queryInput(container);
		expect(document.activeElement).toBe(field);
		expect(
			getComputedStyle(field).outlineStyle,
			'the keyboard-focused field draws an outline'
		).toBe('solid');

		expect(getComputedStyle(field).outlineWidth).toBe('2px');
		expect(getComputedStyle(field).outlineOffset).toBe('2px');
	});

	it('draws only the outline when focused under a form reset that rings inputs', async () => {
		const style = document.createElement('style');
		style.textContent = '@layer base { input:focus { box-shadow: 0 0 0 1px rgb(37, 99, 235); } }';
		document.head.append(style);
		onTestFinished(() => style.remove());
		const { container } = render(Input, { props: { 'aria-label': 'Name' } });

		await userEvent.click(container);
		await userEvent.tab();

		expect(getComputedStyle(queryInput(container)).boxShadow).toBe('none');
		expect(getComputedStyle(queryInput(container)).outlineStyle).toBe('solid');
	});

	it('takes its width from a consumer class', () => {
		const { container } = render(Input, { props: { 'aria-label': 'Name', class: 'w-64' } });

		expect(getComputedStyle(queryInput(container)).width).toBe('256px');
	});

	it.each([
		{ state: 'error', dataState: 'error', invalid: 'true' },
		{ state: 'warn', dataState: 'warn', invalid: null },
		{ state: 'info', dataState: 'info', invalid: null },
		{ state: 'none', dataState: null, invalid: null },
		{ state: undefined, dataState: null, invalid: null }
	] as const)(
		'state $state sets data-field-state $dataState and aria-invalid $invalid',
		({ state, dataState, invalid }) => {
			const { container } = render(Input, { props: { 'aria-label': 'Name', state } });

			expect(queryInput(container).getAttribute('data-field-state')).toBe(dataState);
			expect(queryInput(container).getAttribute('aria-invalid')).toBe(invalid);
		}
	);

	it('takes the danger border in the error state', () => {
		const { container } = render(Input, { props: { 'aria-label': 'Name', state: 'error' } });

		expect(readBorderColor(queryInput(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('disables the input and paints the disabled background', () => {
		const { container } = render(Input, { props: { 'aria-label': 'Name', disabled: true } });

		expect(queryInput(container).disabled, 'native disabled attribute').toBe(true);
		expect(readBackgroundColor(queryInput(container))).toBe(
			resolveUtilityColor('bg-disabled-light', 'backgroundColor')
		);
	});

	it('marks the input readonly with the muted background and no visible border', () => {
		const { container } = render(Input, { props: { 'aria-label': 'Name', readonly: true } });

		expect(queryInput(container).readOnly, 'native readonly attribute').toBe(true);
		expect(readBackgroundColor(queryInput(container))).toBe(
			resolveUtilityColor('bg-light', 'backgroundColor')
		);

		expect(readBorderColor(queryInput(container))).toBe(
			resolveUtilityColor('border-transparent', 'borderTopColor')
		);
	});

	it('paints the disabled fill, not the readonly one, on a readonly input with aria-disabled', () => {
		const { container } = render(Input, {
			props: { 'aria-label': 'Name', readonly: true, 'aria-disabled': 'true' }
		});

		expect(queryInput(container).readOnly, 'native readonly attribute').toBe(true);
		expect(readBackgroundColor(queryInput(container))).toBe(
			resolveUtilityColor('bg-disabled-light', 'backgroundColor')
		);

		expect(getComputedStyle(queryInput(container)).cursor).toBe('not-allowed');
	});

	it('forwards native handlers such as oninput', async () => {
		let typed = '';
		const { container } = render(Input, {
			props: { 'aria-label': 'Name', oninput: (event) => (typed = event.currentTarget.value) }
		});

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('hi');

		expect(typed).toBe('hi');
	});

	it('two-way: bind:value keeps the owner in sync', async () => {
		const { container } = render(BoundInput);

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('hi');

		expect(readOwner(container)).toBe('hi');
	});

	it('two-way: typing updates an owner that starts undefined, and clearing yields an empty string', async () => {
		const { container } = render(UndefinedInput);

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('hi');
		expect(readOwner(container), 'after typing').toBe('"hi"');

		await userEvent.keyboard('{Backspace}{Backspace}');
		expect(readOwner(container), 'after clearing').toBe('""');
	});

	it.each([
		{ mode: 'accepts', accept: true, shown: 'hi' },
		{ mode: 'vetoes', accept: false, shown: '' }
	])('controlled: a function-binding setter $mode typing', async ({ accept, shown }) => {
		const { container } = render(ControlledInput, { props: { accept } });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('hi');

		expect(queryInput(container).value).toBe(shown);
		expect(readOwner(container)).toBe(shown);
	});
});
