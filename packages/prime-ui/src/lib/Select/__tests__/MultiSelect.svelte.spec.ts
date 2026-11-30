import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import BoundMultiSelect from './fixtures/BoundMultiSelect.svelte';
import ControlledMultiSelect from './fixtures/ControlledMultiSelect.svelte';
import HeldBackMultiSelect from './fixtures/HeldBackMultiSelect.svelte';
import UndefinedMultiSelect from './fixtures/UndefinedMultiSelect.svelte';

const trigger = (container: Element) => container.querySelector('button')!;
const owner = (container: Element) => container.querySelector('[data-testid="owner"]')?.textContent;
const listbox = () => document.querySelector('[role="listbox"]');

const optionLabeled = async (label: string) => {
	let option: Element | undefined;
	await vi.waitFor(() => {
		option = [...document.querySelectorAll('[role="option"]')].find((candidate) =>
			candidate.textContent?.includes(label)
		);
		expect(option, `an option labeled ${label} is listed`).toBeTruthy();
	});
	return option!;
};

afterEach(async () => {
	if (listbox()) await userEvent.keyboard('{Escape}');
});

const CLOSE_SETTLE_MS = 400;

const addOutsideInput = () => {
	const input = document.createElement('input');
	input.setAttribute('aria-label', 'Outside');
	input.style.cssText = 'position: fixed; right: 0; bottom: 0';
	document.body.append(input);
	return input;
};

afterEach(() => {
	document.querySelectorAll('input[aria-label="Outside"]').forEach((input) => input.remove());
});

describe('MultiSelect', () => {
	it('closes on a press outside and focuses the pressed input', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(trigger(container));
		await optionLabeled('Small');
		const input = addOutsideInput();

		await userEvent.click(input);

		await vi.waitFor(() => expect(listbox(), 'list closed').toBeNull());
		await new Promise((resolve) => setTimeout(resolve, CLOSE_SETTLE_MS));
		expect(document.activeElement).toBe(input);
	});

	it('shows the label from items for the bound value on the closed trigger', () => {
		const { container } = render(BoundMultiSelect);

		expect(trigger(container).textContent?.trim()).toBe('Small');
	});

	it('two-way: picking a second option adds it', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(trigger(container));

		await userEvent.click(await optionLabeled('Medium'));

		await vi.waitFor(() => expect(owner(container)).toBe('sm,md'));
	});

	it('two-way: shows the placeholder while the owner state is undefined', () => {
		const { container } = render(UndefinedMultiSelect);

		expect(trigger(container).textContent?.trim()).toBe('Pick sizes');
		expect(owner(container)).toBe('undefined');
	});

	it('two-way: writes a pick back to owner state that starts undefined', async () => {
		const { container } = render(UndefinedMultiSelect);
		await userEvent.click(trigger(container));

		await userEvent.click(await optionLabeled('Medium'));

		await vi.waitFor(() => expect(owner(container)).toBe('md'));
	});

	it('keeps the list open after a pick', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(trigger(container));

		await userEvent.click(await optionLabeled('Medium'));

		await vi.waitFor(() => expect(owner(container)).toBe('sm,md'));
		expect(listbox(), 'list stays open after a pick').not.toBeNull();
	});

	it('two-way: picking a selected option again removes it', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(trigger(container));

		await userEvent.click(await optionLabeled('Small'));

		await vi.waitFor(() => expect(owner(container)).toBe(''));
	});

	it('shows every selected label on the closed trigger after the list closes', async () => {
		const { container } = render(BoundMultiSelect);
		await userEvent.click(trigger(container));
		await userEvent.click(await optionLabeled('Medium'));

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(listbox(), 'list closed').toBeNull());
		expect(trigger(container).textContent?.trim()).toBe('Small, Medium');
	});

	it('two-way: ArrowDown opens, ArrowDown highlights the next option, Enter toggles it', async () => {
		const { container } = render(BoundMultiSelect);
		trigger(container).focus();

		await userEvent.keyboard('{ArrowDown}');
		await vi.waitFor(() => expect(listbox(), 'list opened').toBeTruthy());
		await userEvent.keyboard('{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(owner(container)).toBe('sm,md'));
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
			await userEvent.click(trigger(container));

			await userEvent.click(await optionLabeled('Medium'));

			await vi.waitFor(() => expect(owner(container)).toBe(expected));
		}
	);
});

describe('MultiSelect held back with aria-disabled', () => {
	it('with aria-disabled, keeps focus and opens on neither click, Enter, Space, ArrowDown, nor a typed letter', async () => {
		const { container } = render(HeldBackMultiSelect);
		const before = owner(container);
		trigger(container).focus();

		// Playwright refuses to click an aria-disabled element, so dispatch the press directly.
		for (const type of ['pointerdown', 'pointerup', 'click']) {
			trigger(container).dispatchEvent(
				new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' })
			);
		}
		expect(listbox(), 'a press opened the list').toBeNull();
		for (const key of ['{Enter}', '{ }', '{ArrowDown}', 'm']) {
			await userEvent.keyboard(key);
			expect(listbox(), `${key} opened the list`).toBeNull();
		}

		expect(trigger(container)).toBe(document.activeElement);
		expect(trigger(container).getAttribute('aria-expanded')).toBe('false');
		expect(owner(container)).toBe(before);
	});

	it('with aria-disabled, blocks the opening keys and lets Escape and shortcuts through', () => {
		const { container } = render(HeldBackMultiSelect);
		const keydown = (init: KeyboardEventInit) => {
			const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
			trigger(container).dispatchEvent(event);
			return event.defaultPrevented;
		};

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
			expect(keydown({ key }), `${key} is blocked`).toBe(true);
		}
		for (const init of [
			{ key: 'Escape' },
			{ key: 'Tab' },
			{ key: 'F5' },
			{ key: 'r', ctrlKey: true },
			{ key: 'c', metaKey: true },
			{ key: 'l', altKey: true }
		]) {
			expect(keydown(init), `${JSON.stringify(init)} passes through`).toBe(false);
		}
	});

	it('with aria-disabled, a pointer press leaves the trigger focused and the list closed', () => {
		const { container } = render(HeldBackMultiSelect);
		const outside = document.createElement('input');
		outside.setAttribute('aria-label', 'Outside');
		document.body.append(outside);
		outside.focus();

		trigger(container).dispatchEvent(
			new PointerEvent('pointerdown', {
				bubbles: true,
				cancelable: true,
				button: 0,
				pointerType: 'mouse'
			})
		);

		expect(trigger(container)).toBe(document.activeElement);
		expect(listbox(), 'the press opened the list').toBeNull();
		outside.remove();
	});
});
