import { mdiCheckboxBlankOutline, mdiCheckboxIntermediate, mdiCheckboxMarked } from '@mdi/js';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { readIconPath, readOwner } from '../../../../test/readouts.ts';
import Checkbox from '../Checkbox.svelte';
import BoundCheckbox from './fixtures/BoundCheckbox.svelte';
import ControlledCheckbox from './fixtures/ControlledCheckbox.svelte';
import UndefinedCheckbox from './fixtures/UndefinedCheckbox.svelte';

function queryBox(container: Element) {
	return container.querySelector<HTMLButtonElement>('[role="checkbox"]')!;
}

function readOwnerIndeterminate(container: Element) {
	return container.querySelector('[data-testid="owner-indeterminate"]')?.textContent;
}

describe('Checkbox', () => {
	it('renders an unchecked, valid checkbox by default', () => {
		const { container } = render(Checkbox);

		expect(queryBox(container).getAttribute('aria-checked')).toBe('false');
		expect(queryBox(container).getAttribute('aria-invalid')).toBeNull();
		expect(readIconPath(container)).toBe(mdiCheckboxBlankOutline);
	});

	it.each([
		{ props: { checked: true }, ariaChecked: 'true', icon: mdiCheckboxMarked },
		{ props: { indeterminate: true }, ariaChecked: 'mixed', icon: mdiCheckboxIntermediate }
	])(
		'reflects $props as aria-checked $ariaChecked with the matching icon',
		({ props, ariaChecked, icon }) => {
			const { container } = render(Checkbox, { props });

			expect(queryBox(container).getAttribute('aria-checked')).toBe(ariaChecked);
			expect(readIconPath(container)).toBe(icon);
		}
	);

	it('disables the button when disabled', () => {
		const { container } = render(Checkbox, { props: { disabled: true } });

		expect(queryBox(container).disabled, 'native disabled attribute').toBe(true);
	});

	it('wears the shared focus ring', () => {
		const { container } = render(Checkbox);

		expect(queryBox(container).classList.contains('focus-ring'), 'focus-ring utility').toBe(true);
	});

	it('is invalid in the error state', () => {
		const { container } = render(Checkbox, { props: { state: 'error' } });

		expect(queryBox(container).getAttribute('aria-invalid')).toBe('true');
	});

	it.each([
		{ props: {}, color: 'text-subtle-2' },
		{ props: { checked: true }, color: 'text-default' },
		{ props: { indeterminate: true }, color: 'text-default' },
		{ props: { state: 'error' }, color: 'text-danger-dark' },
		{ props: { checked: true, state: 'error' }, color: 'text-danger-dark' },
		{ props: { checked: true, disabled: true }, color: 'text-disabled-dark' },
		{ props: { disabled: true, state: 'error' }, color: 'text-disabled-dark' }
	] as const)('paints the default icon $color for $props', ({ props, color }) => {
		const { container } = render(Checkbox, { props });

		expect(readTextColor(container.querySelector('svg')!)).toBe(
			resolveUtilityColor(color, 'color')
		);
	});

	it('renders children in place of the icon, passing the checked and indeterminate state', () => {
		const children = createRawSnippet<[{ checked: boolean; indeterminate: boolean }]>((state) => ({
			render: () => `<span>${state().checked} ${state().indeterminate}</span>`
		}));

		const { container } = render(Checkbox, { props: { checked: true, children } });

		expect(queryBox(container).querySelector('svg'), 'default icon replaced').toBeNull();
		expect(queryBox(container).textContent).toBe('true false');
	});

	it('runs a consumer onclick first, and its preventDefault keeps the box unchecked', async () => {
		const { container } = render(Checkbox, {
			props: { onclick: (event: MouseEvent) => event.preventDefault() }
		});

		await userEvent.click(queryBox(container));

		expect(queryBox(container).getAttribute('aria-checked')).toBe('false');
	});

	it('renders a hidden form input carrying name and value when given a name', () => {
		const { container } = render(Checkbox, {
			props: { name: 'terms', value: 'yes', checked: true }
		});

		const hidden = container.querySelector<HTMLInputElement>('input[name="terms"]')!;
		expect(hidden.value).toBe('yes');
		expect(hidden.checked, 'hidden input mirrors checked').toBe(true);
	});

	it('two-way: bind:checked keeps the owner in sync', async () => {
		const { container } = render(BoundCheckbox);

		await userEvent.click(queryBox(container));

		expect(queryBox(container).getAttribute('aria-checked')).toBe('true');
		expect(readOwner(container)).toBe('true');
	});

	it('two-way: a click on an indeterminate box clears indeterminate and checks it in the owner', async () => {
		const { container } = render(BoundCheckbox, { props: { indeterminate: true } });

		await userEvent.click(queryBox(container));

		expect(queryBox(container).getAttribute('aria-checked')).toBe('true');
		expect(readOwner(container)).toBe('true');
		expect(readOwnerIndeterminate(container)).toBe('false');
	});

	it('two-way: renders unchecked from undefined state and writes a boolean back', async () => {
		const { container } = render(UndefinedCheckbox);

		expect(queryBox(container).getAttribute('aria-checked')).toBe('false');
		expect(readOwner(container)).toBe('undefined');

		await userEvent.click(queryBox(container));

		expect(readOwner(container)).toBe('true');
	});

	it.each([
		{ accept: true, result: 'true' },
		{ accept: false, result: 'false' }
	])(
		'controlled: a function-binding setter with accept=$accept leaves the owner $result',
		async ({ accept, result }) => {
			const { container } = render(ControlledCheckbox, { props: { accept } });

			await userEvent.click(queryBox(container));

			expect(queryBox(container).getAttribute('aria-checked')).toBe(result);
			expect(readOwner(container)).toBe(result);
		}
	);

	it('with aria-disabled, keeps focus and toggles on neither click nor Space', async () => {
		const { container } = render(Checkbox, {
			props: { 'aria-label': 'Accept', 'aria-disabled': 'true' }
		});

		queryBox(container).focus();

		await userEvent.keyboard(' ');

		expect(document.activeElement, 'focus stays on the box').toBe(queryBox(container));
		expect(queryBox(container).getAttribute('aria-checked'), 'after Space').toBe('false');

		// Playwright refuses to click an aria-disabled element, so dispatch the click directly.
		queryBox(container).click();

		expect(queryBox(container).getAttribute('aria-checked'), 'after click').toBe('false');
		expect(queryBox(container).disabled, 'not natively disabled').toBe(false);
		expect(readTextColor(container.querySelector('svg')!)).toBe(
			resolveUtilityColor('text-disabled-dark', 'color')
		);
	});
});
