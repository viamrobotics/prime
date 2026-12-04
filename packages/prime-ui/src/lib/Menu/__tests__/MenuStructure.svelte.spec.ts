import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { queryMenus } from '../../../../test/locators.ts';
import { waitForFrame } from '../../../../test/waits.ts';
import StructuredMenu from './fixtures/StructuredMenu.svelte';

function queryTrigger(container: Element) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === 'Open'
	)!;
}

function readLog(container: Element) {
	return container.querySelector('[data-testid="log"]')?.textContent;
}

function queryItem(name: string) {
	return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
		(candidate) => candidate.textContent?.trim() === name
	)!;
}

function querySubTrigger() {
	return document.querySelector<HTMLElement>('[aria-haspopup="menu"]:not(button)')!;
}

async function openMenu(container: Element) {
	await userEvent.click(queryTrigger(container));
	await vi.waitFor(() =>
		expect(
			queryMenus()[0]?.contains(document.activeElement),
			'focus moved into the open menu'
		).toBe(true)
	);

	await waitForFrame();
	await waitForFrame();
}

async function focusSubTrigger(container: Element) {
	await openMenu(container);
	await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
	await vi.waitFor(() => expect(document.activeElement).toBe(querySubTrigger()));
}

async function openSub(container: Element) {
	await focusSubTrigger(container);
	await userEvent.keyboard('{ArrowRight}');
	await vi.waitFor(() => expect(document.activeElement).toBe(queryItem('PDF')));
	await waitForFrame();
}

afterEach(async () => {
	if (queryMenus().length > 0) await userEvent.keyboard('{Escape}');
	await vi.waitFor(() => expect(queryMenus()).toHaveLength(0));
});

describe('Menu structure', () => {
	it('renders the separator with its role', async () => {
		const { container } = render(StructuredMenu);
		await openMenu(container);

		expect(document.querySelectorAll('[role="separator"]')).toHaveLength(1);
	});

	it('labels the group by its heading', async () => {
		const { container } = render(StructuredMenu);
		await openMenu(container);

		const group = document.querySelector('[role="group"][aria-labelledby]')!;
		const labelledBy = group.getAttribute('aria-labelledby')!;
		expect(document.getElementById(labelledBy)?.textContent?.trim()).toBe('File');
	});

	it('marks the sub trigger as a closed menu popup', async () => {
		const { container } = render(StructuredMenu);
		await openMenu(container);

		expect(querySubTrigger().getAttribute('aria-haspopup')).toBe('menu');
		expect(querySubTrigger().getAttribute('data-state')).toBe('closed');
		expect(queryMenus()).toHaveLength(1);
	});

	it('opens the submenu with ArrowRight and focuses its first item', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		expect(queryMenus()).toHaveLength(2);
		expect(querySubTrigger().getAttribute('data-state')).toBe('open');
	});

	it('closes the submenu with ArrowLeft and returns focus to the sub trigger', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		await userEvent.keyboard('{ArrowLeft}');

		await vi.waitFor(() => expect(queryMenus()).toHaveLength(1));
		await vi.waitFor(() => expect(document.activeElement).toBe(querySubTrigger()));
	});

	it('opens the submenu with Enter', async () => {
		const { container } = render(StructuredMenu);
		await focusSubTrigger(container);

		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(queryMenus()).toHaveLength(2));
	});

	it('moves focus to a submenu item by typeahead', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		await userEvent.keyboard('m');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryItem('Markdown')));
	});

	it('gives the submenu panel a unique id that the sub trigger controls', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		const panel = queryMenus()[1]!;
		expect(panel.id).not.toBe('');
		expect(document.querySelectorAll(`[id="${panel.id}"]`)).toHaveLength(1);
		expect(querySubTrigger().getAttribute('aria-controls')).toBe(panel.id);
	});

	it('activates a submenu item and closes every menu', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(readLog(container)).toBe('PNG'));
		await vi.waitFor(() => expect(queryMenus()).toHaveLength(0));
	});

	it('closes every menu on Escape from the submenu and refocuses the trigger', async () => {
		const { container } = render(StructuredMenu);
		await openSub(container);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryMenus()).toHaveLength(0));
		await vi.waitFor(() => expect(document.activeElement).toBe(queryTrigger(container)));
	});
});
