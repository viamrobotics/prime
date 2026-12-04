import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { queryMenu } from '../../../../test/locators.ts';
import { waitForFrame } from '../../../../test/waits.ts';
import BoundSelection from './fixtures/BoundSelection.svelte';
import ControlledSelection from './fixtures/ControlledSelection.svelte';
import UndefinedSelection from './fixtures/UndefinedSelection.svelte';

function readTestIdText(container: Element, id: string) {
	return container.querySelector(`[data-testid="${id}"]`)?.textContent;
}

function queryTrigger(container: Element) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === 'Open'
	)!;
}

function queryEntry(role: string, name: string) {
	return [...document.querySelectorAll<HTMLElement>(`[role="${role}"]`)].find(
		(candidate) => candidate.textContent?.trim() === name
	)!;
}

function queryCheckbox(name: string) {
	return queryEntry('menuitemcheckbox', name);
}

function queryRadio(name: string) {
	return queryEntry('menuitemradio', name);
}

async function openMenu(container: Element) {
	await userEvent.click(queryTrigger(container));
	await vi.waitFor(() =>
		expect(queryMenu()?.contains(document.activeElement), 'focus moved into the open menu').toBe(
			true
		)
	);

	await waitForFrame();
	await waitForFrame();
}

async function focus(element: HTMLElement) {
	element.focus();
	await vi.waitFor(() => expect(document.activeElement).toBe(element));
}

function setLock(on: boolean) {
	const lock = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
	if (lock.checked !== on) lock.click();
}

afterEach(async () => {
	const lock = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (lock?.checked) lock.click();
	if (queryMenu()) await userEvent.keyboard('{Escape}');
});

describe('Menu selection', () => {
	it('renders an unchecked checkbox item without a check icon', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);

		expect(queryCheckbox('Show hidden').getAttribute('aria-checked')).toBe('false');
		expect(queryCheckbox('Show hidden').querySelector('svg')).toBeNull();
	});

	it('toggles on click and shows the check icon on reopen', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		await userEvent.click(queryCheckbox('Show hidden'));

		await vi.waitFor(() => expect(readTestIdText(container, 'hidden')).toBe('true'));
		await vi.waitFor(() => expect(queryMenu()).toBeNull());

		await openMenu(container);
		expect(queryCheckbox('Show hidden').getAttribute('aria-checked')).toBe('true');
		expect(queryCheckbox('Show hidden').querySelector('svg')).not.toBeNull();
	});

	it('toggles on Space and closes the menu', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		await focus(queryCheckbox('Show hidden'));
		await userEvent.keyboard(' ');

		await vi.waitFor(() => expect(readTestIdText(container, 'hidden')).toBe('true'));
		await vi.waitFor(() => expect(queryMenu()).toBeNull());
	});

	it('toggles on Enter', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		await focus(queryCheckbox('Show hidden'));
		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(readTestIdText(container, 'hidden')).toBe('true'));
	});

	it('does not toggle a disabled checkbox item', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		const locked = queryCheckbox('Locked');
		expect(locked.getAttribute('aria-checked')).toBe('true');
		locked.focus();
		await userEvent.keyboard('{Enter}');
		await waitForFrame();

		expect(queryCheckbox('Locked').getAttribute('aria-checked')).toBe('true');
		expect(queryMenu()).not.toBeNull();
	});

	it.each([
		{ decision: 'vetoes', isLocked: true, expected: 'false' },
		{ decision: 'accepts', isLocked: false, expected: 'true' }
	])(
		'a setter that $decision the checkbox toggle leaves it $expected',
		async ({ isLocked, expected }) => {
			const { container } = render(ControlledSelection);
			setLock(isLocked);
			await openMenu(container);

			await userEvent.click(queryCheckbox('Show hidden'));
			await waitForFrame();

			expect(readTestIdText(container, 'hidden')).toBe(expected);
		}
	);

	it('labels the radio group by a heading inside it', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);

		const group = document.querySelector('[role="group"][aria-labelledby]')!;
		const heading = document.getElementById(group.getAttribute('aria-labelledby')!);
		expect(heading?.textContent?.trim()).toBe('Size');
	});

	it('renders each radio item as a menuitemradio', async () => {
		const { container } = render(BoundSelection);

		await openMenu(container);

		const names = [...document.querySelectorAll('[role="menuitemradio"]')].map((candidate) =>
			candidate.textContent?.trim()
		);

		expect(names).toStrictEqual(['Small', 'Medium', 'Large']);
	});

	it('checks the radio item matching the bound value', async () => {
		const { container } = render(BoundSelection);

		await openMenu(container);

		expect(queryRadio('Small').getAttribute('aria-checked')).toBe('true');
	});

	it('selects a radio item on click and shows it checked on reopen', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		await userEvent.click(queryRadio('Medium'));

		await vi.waitFor(() => expect(readTestIdText(container, 'size')).toBe('Medium'));
		await vi.waitFor(() => expect(queryMenu()).toBeNull());

		await openMenu(container);
		expect(queryRadio('Medium').getAttribute('aria-checked')).toBe('true');
		expect(queryRadio('Medium').querySelector('svg')).not.toBeNull();
		expect(queryRadio('Small').getAttribute('aria-checked')).toBe('false');
		expect(queryRadio('Large').getAttribute('aria-checked')).toBe('false');
	});

	it('selects a radio item on Enter', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		await focus(queryRadio('Large'));
		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(readTestIdText(container, 'size')).toBe('Large'));
	});

	it.each([
		{ decision: 'vetoes', isLocked: true, expected: 'Small' },
		{ decision: 'accepts', isLocked: false, expected: 'Medium' }
	])(
		'a setter that $decision the radio selection leaves it $expected',
		async ({ isLocked, expected }) => {
			const { container } = render(ControlledSelection);
			setLock(isLocked);
			await openMenu(container);

			await userEvent.click(queryRadio('Medium'));
			await waitForFrame();

			expect(readTestIdText(container, 'size')).toBe(expected);
		}
	);

	it('opens a menu whose bound open starts undefined', async () => {
		const { container } = render(UndefinedSelection);

		await openMenu(container);

		expect(readTestIdText(container, 'open')).toBe('true');
	});

	it('toggles a checkbox item whose bound checked starts undefined', async () => {
		const { container } = render(UndefinedSelection);
		await openMenu(container);

		await userEvent.click(queryCheckbox('Show hidden'));

		await vi.waitFor(() => expect(readTestIdText(container, 'hidden')).toBe('true'));
	});

	it('selects a radio item whose bound value starts undefined', async () => {
		const { container } = render(UndefinedSelection);
		await openMenu(container);

		await userEvent.click(queryRadio('Large'));

		await vi.waitFor(() => expect(readTestIdText(container, 'size')).toBe('Large'));
	});

	it('renders the shortcut as a decorative kbd inside its item', async () => {
		const { container } = render(BoundSelection);
		await openMenu(container);
		const save = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
			(candidate) => candidate.textContent?.includes('Save')
		)!;

		const shortcut = save.querySelector('kbd');

		expect(shortcut?.getAttribute('aria-hidden')).toBe('true');
		expect(shortcut?.textContent).toBe('⌘S');
	});
});
