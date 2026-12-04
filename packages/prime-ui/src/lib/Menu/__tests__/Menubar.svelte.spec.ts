import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { queryMenu } from '../../../../test/locators.ts';
import { waitForFrame } from '../../../../test/waits.ts';
import BasicMenubar from './fixtures/BasicMenubar.svelte';

const PAGE_PADDING_PX = 2000;

const BAR_OFFSET_FROM_VIEWPORT_TOP_PX = 200;

const CLOSE_SETTLE_MS = 400;

function queryTrigger(name: string) {
	return [...document.querySelectorAll<HTMLElement>('[role="menubar"] [role="menuitem"]')].find(
		(candidate) => candidate.textContent?.trim() === name
	)!;
}

function queryItem(name: string) {
	return [...document.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(
		(candidate) =>
			candidate.textContent?.trim().startsWith(name) && !candidate.closest('[role="menubar"]')
	)!;
}

function readTestIdText(container: Element, id: string) {
	return container.querySelector(`[data-testid="${id}"]`)?.textContent;
}

async function openMenu(name: string) {
	await userEvent.click(queryTrigger(name));
	await vi.waitFor(() => expect(queryMenu()?.getAttribute('aria-label')).toBe(name));
	await vi.waitFor(() =>
		expect(queryMenu()?.contains(document.activeElement), 'focus moved into the open menu').toBe(
			true
		)
	);

	await waitForFrame();
	await waitForFrame();
}

function parkPointerOffTheBar(container: Element) {
	return userEvent.hover(container.querySelector('input[aria-label="Outside"]')!);
}

function waitForMenuLabel(label: string) {
	return vi.waitFor(() => expect(queryMenu()?.getAttribute('aria-label')).toBe(label));
}

function scrollBarIntoTallPage() {
	document.body.style.paddingBlock = `${PAGE_PADDING_PX}px`;
	window.scrollTo(0, PAGE_PADDING_PX - BAR_OFFSET_FROM_VIEWPORT_TOP_PX);
}

afterEach(async () => {
	if (queryMenu()) await userEvent.keyboard('{Escape}');
	await vi.waitFor(() => expect(queryMenu()).toBeNull());
	document.body.style.paddingBlock = '';
});

describe('Menubar', () => {
	it('renders a menubar with one menuitem trigger per menu', () => {
		render(BasicMenubar);

		const bar = document.querySelector('[role="menubar"]')!;
		const triggers = [...bar.querySelectorAll('[role="menuitem"]')].map((node) =>
			node.textContent?.trim()
		);

		expect(triggers).toEqual(['File', 'Edit', 'View']);
		expect(queryMenu()).toBeNull();
	});

	it('opens a menu on click', async () => {
		render(BasicMenubar);

		await openMenu('Edit');

		expect(queryTrigger('Edit').getAttribute('aria-expanded')).toBe('true');
	});

	it('does not scroll the page when a menu opens', async () => {
		render(BasicMenubar);
		scrollBarIntoTallPage();

		await openMenu('Edit');

		expect(window.scrollY).toBe(PAGE_PADDING_PX - BAR_OFFSET_FROM_VIEWPORT_TOP_PX);
	});

	it('opens the next menu on ArrowRight and the previous on ArrowLeft', async () => {
		render(BasicMenubar);
		await openMenu('Edit');

		await userEvent.keyboard('{ArrowRight}');
		await waitForMenuLabel('View');

		await userEvent.keyboard('{ArrowLeft}');
		await waitForMenuLabel('Edit');
	});

	it('wraps from the last menu to the first', async () => {
		render(BasicMenubar);
		await openMenu('View');

		await userEvent.keyboard('{ArrowRight}');
		await waitForMenuLabel('File');

		await userEvent.keyboard('{ArrowLeft}');
		await waitForMenuLabel('View');
	});

	it('moves focus between closed triggers with the arrow keys', async () => {
		render(BasicMenubar);
		queryTrigger('File').focus();

		await userEvent.keyboard('{ArrowRight}');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryTrigger('Edit')));
		expect(queryMenu()).toBeNull();
	});

	it('opens a menu on ArrowDown from a focused trigger and focuses its first item', async () => {
		const { container } = render(BasicMenubar);
		await parkPointerOffTheBar(container);
		queryTrigger('Edit').focus();

		await userEvent.keyboard('{ArrowDown}');

		await waitForMenuLabel('Edit');
		await vi.waitFor(() => expect(document.activeElement).toBe(queryItem('Undo')));
	});

	it('closes on Escape and returns focus to the trigger', async () => {
		render(BasicMenubar);
		await openMenu('Edit');

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(document.activeElement).toBe(queryTrigger('Edit'));
	});

	it('closes on a press outside and focuses the pressed input', async () => {
		render(BasicMenubar);
		await openMenu('Edit');
		const input = document.querySelector<HTMLInputElement>('input[aria-label="Outside"]')!;

		await userEvent.click(input);

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		await new Promise((resolve) => setTimeout(resolve, CLOSE_SETTLE_MS));
		expect(
			document.activeElement,
			`focus ${CLOSE_SETTLE_MS}ms after the close, once every deferred focus move has run`
		).toBe(input);
	});

	it('moves the highlight by type-ahead', async () => {
		render(BasicMenubar);
		await openMenu('Edit');

		await userEvent.keyboard('r');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryItem('Redo')));
	});

	it('fires onclick on an item and closes the menu', async () => {
		const { container } = render(BasicMenubar);
		await openMenu('Edit');

		await userEvent.click(queryItem('Undo'));

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readTestIdText(container, 'log')).toBe('Undo');
	});

	it('toggles a checkbox item', async () => {
		const { container } = render(BasicMenubar);
		await openMenu('View');

		await userEvent.click(document.querySelector('[role="menuitemcheckbox"]')!);

		await vi.waitFor(() => expect(readTestIdText(container, 'grid')).toBe('true'));
	});

	it('renders the shared separator part in its content', async () => {
		render(BasicMenubar);
		await openMenu('File');

		expect(queryMenu()?.querySelectorAll('[role="separator"]')).toHaveLength(1);
	});

	it('renders the shared shortcut part in an item', async () => {
		render(BasicMenubar);
		await openMenu('File');

		expect(queryItem('New').querySelector('kbd')?.textContent).toBe('⌘N');
	});

	it('activates an item in a submenu', async () => {
		const { container } = render(BasicMenubar);
		await openMenu('File');

		await userEvent.click(queryItem('Export'));
		await vi.waitFor(() => expect(queryItem('PDF')).toBeTruthy());
		await userEvent.click(queryItem('PDF'));

		await vi.waitFor(() => expect(readTestIdText(container, 'log')).toBe('PDF'));
	});
});
