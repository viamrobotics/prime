import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { queryButton, queryListbox } from '../../../../test/locators.ts';
import { addOutsideInput } from '../../../../test/outside-input.ts';
import { readOwner } from '../../../../test/readouts.ts';
import { waitForOption } from '../../../../test/select.ts';
import BoundMultiSelect from './fixtures/BoundMultiSelect.svelte';
import ControlledMultiSelect from './fixtures/ControlledMultiSelect.svelte';
import HeldBackMultiSelect from './fixtures/HeldBackMultiSelect.svelte';
import UndefinedMultiSelect from './fixtures/UndefinedMultiSelect.svelte';

const CLOSE_SETTLE_MS = 400;

afterEach(async () => {
	if (queryListbox()) await userEvent.keyboard('{Escape}');
});

afterEach(() => {
	document.querySelectorAll('input[aria-label="Outside"]').forEach((input) => input.remove());
});

describe('MultiSelect', () => {
	it('closes on a press outside and focuses the pressed input', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(queryButton(container));
		await waitForOption('Small');
		const input = addOutsideInput();

		await userEvent.click(input);

		await vi.waitFor(() => expect(queryListbox(), 'list closed').toBeNull());
		await new Promise((resolve) => setTimeout(resolve, CLOSE_SETTLE_MS));
		expect(document.activeElement).toBe(input);
	});

	it('shows the label from items for the bound value on the closed trigger', () => {
		const { container } = render(BoundMultiSelect);

		expect(queryButton(container).textContent?.trim()).toBe('Small');
	});

	it('two-way: picking a second option adds it', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(queryButton(container));

		await userEvent.click(await waitForOption('Medium'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('sm,md'));
	});

	it('two-way: shows the placeholder while the owner state is undefined', () => {
		const { container } = render(UndefinedMultiSelect);

		expect(queryButton(container).textContent?.trim()).toBe('Pick sizes');
		expect(readOwner(container)).toBe('undefined');
	});

	it('two-way: writes a pick back to owner state that starts undefined', async () => {
		const { container } = render(UndefinedMultiSelect);
		await userEvent.click(queryButton(container));

		await userEvent.click(await waitForOption('Medium'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('md'));
	});

	it('keeps the list open after a pick', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(queryButton(container));

		await userEvent.click(await waitForOption('Medium'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('sm,md'));
		expect(queryListbox(), 'list stays open after a pick').not.toBeNull();
	});

	it('two-way: picking a selected option again removes it', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(queryButton(container));

		await userEvent.click(await waitForOption('Small'));

		await vi.waitFor(() => expect(readOwner(container)).toBe(''));
	});

	it('shows every selected label on the closed trigger after the list closes', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(queryButton(container));
		await userEvent.click(await waitForOption('Medium'));

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryListbox(), 'list closed').toBeNull());
		expect(queryButton(container).textContent?.trim()).toBe('Small, Medium');
	});

	it('two-way: ArrowDown opens, ArrowDown highlights the next option, Enter toggles it', async () => {
		const { container } = render(BoundMultiSelect);
		queryButton(container).focus();

		await userEvent.keyboard('{ArrowDown}');
		await vi.waitFor(() => expect(queryListbox(), 'list opened').toBeTruthy());
		await userEvent.keyboard('{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('sm,md'));
	});

	it('renders one hidden form input per selected value when given a name', () => {
		const { container } = render(BoundMultiSelect, { props: { name: 'sizes' } });

		const inputs = [...container.querySelectorAll<HTMLInputElement>('input[name="sizes"]')];
		expect(inputs.map((input) => input.value)).toEqual(['sm']);
	});

	it.each([
		{ accept: false, expected: 'sm' },
		{ accept: true, expected: 'sm,md' }
	])(
		'controlled: a function-binding setter with accept=$accept leaves $expected',
		async ({ accept, expected }) => {
			const { container } = render(ControlledMultiSelect, { props: { accept } });
			await userEvent.click(queryButton(container));

			await userEvent.click(await waitForOption('Medium'));

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
		}
	);
});

describe('MultiSelect held back with aria-disabled', () => {
	it('with aria-disabled, keeps focus and opens on neither click, Enter, Space, ArrowDown, nor a typed letter', async () => {
		const { container } = render(HeldBackMultiSelect);
		const before = readOwner(container);
		queryButton(container).focus();

		// Playwright refuses to click an aria-disabled element, so dispatch the press directly.
		for (const type of ['pointerdown', 'pointerup', 'click']) {
			queryButton(container).dispatchEvent(
				new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' })
			);
		}

		expect(queryListbox(), 'a press opened the list').toBeNull();
		for (const key of ['{Enter}', '{ }', '{ArrowDown}', 'm']) {
			await userEvent.keyboard(key);
			expect(queryListbox(), `${key} opened the list`).toBeNull();
		}

		expect(queryButton(container)).toBe(document.activeElement);
		expect(queryButton(container).getAttribute('aria-expanded')).toBe('false');
		expect(readOwner(container)).toBe(before);
	});

	it('with aria-disabled, blocks the opening keys and lets Escape and shortcuts through', () => {
		const { container } = render(HeldBackMultiSelect);
		function dispatchKeydown(init: KeyboardEventInit) {
			const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
			queryButton(container).dispatchEvent(event);
			return event.defaultPrevented;
		}

		for (const key of [
			'Enter',
			' ',
			'ArrowUp',
			'ArrowDown',
			'Home',
			'End',
			'PageUp',
			'PageDown',
			'm'
		]) {
			expect(dispatchKeydown({ key }), `${key} is blocked`).toBe(true);
		}

		for (const init of [
			{ key: 'Escape' },
			{ key: 'Tab' },
			{ key: 'F5' },
			{ key: 'r', ctrlKey: true },
			{ key: 'c', metaKey: true },
			{ key: 'l', altKey: true }
		]) {
			expect(dispatchKeydown(init), `${JSON.stringify(init)} passes through`).toBe(false);
		}
	});

	it('with aria-disabled, a pointer press leaves the trigger focused and the list closed', () => {
		const { container } = render(HeldBackMultiSelect);
		const outside = document.createElement('input');
		outside.setAttribute('aria-label', 'Outside');
		document.body.append(outside);
		outside.focus();

		queryButton(container).dispatchEvent(
			new PointerEvent('pointerdown', {
				bubbles: true,
				cancelable: true,
				button: 0,
				pointerType: 'mouse'
			})
		);

		expect(queryButton(container)).toBe(document.activeElement);
		expect(queryListbox(), 'the press opened the list').toBeNull();
		outside.remove();
	});
});
