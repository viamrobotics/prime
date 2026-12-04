import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryMenu } from '../../../../test/locators.ts';
import { addOutsideInput } from '../../../../test/outside-input.ts';
import { waitForFrame } from '../../../../test/waits.ts';
import BasicMenu from './fixtures/BasicMenu.svelte';
import ControlledMenu from './fixtures/ControlledMenu.svelte';

const CLOSE_SETTLE_MS = 400;

const ROOM_ABOVE_TRIGGER_PX = 400;

function queryLabeledButton(container: Element, label: string) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === label
	)!;
}

function queryTrigger(container: Element) {
	return queryLabeledButton(container, 'Open');
}

function readTestIdText(container: Element, id: string) {
	return container.querySelector(`[data-testid="${id}"]`)?.textContent;
}

function readOwner(container: Element) {
	return readTestIdText(container, 'owner');
}

function readLog(container: Element) {
	return readTestIdText(container, 'log');
}

function queryItem(name: string) {
	return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
		(candidate) => candidate.textContent?.trim() === name
	)!;
}

function waitForFocused(name: string) {
	return vi.waitFor(() => expect(document.activeElement).toBe(queryItem(name)));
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

async function openOnFirstItem(container: Element) {
	await openMenu(container);
	await userEvent.keyboard('{ArrowDown}');
	await waitForFocused('New');
}

function createRoomAboveTrigger() {
	document.body.style.paddingTop = `${ROOM_ABOVE_TRIGGER_PX}px`;
}

afterEach(async () => {
	const lock = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (lock?.checked) lock.click();
	if (queryMenu()) await userEvent.keyboard('{Escape}');
});

afterEach(() => {
	document.querySelectorAll('input[aria-label="Outside"]').forEach((input) => input.remove());
	document.body.style.paddingTop = '';
});

describe('Menu', () => {
	it('closes on a press outside that does not reach the input, returning focus to the trigger', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);
		const input = addOutsideInput();

		await userEvent.click(input, { force: true });

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		await new Promise((resolve) => setTimeout(resolve, CLOSE_SETTLE_MS));
		expect(document.activeElement).toBe(queryTrigger(container));
	});

	it('is closed by default', () => {
		const { container } = render(BasicMenu);

		expect(queryMenu()).toBeNull();
		expect(readOwner(container)).toBe('false');
	});

	it('opens on trigger click with role menu', async () => {
		const { container } = render(BasicMenu);

		await openMenu(container);

		expect(queryMenu()?.textContent).toContain('Rename');
		expect(queryTrigger(container).dataset.state).toBe('open');
	});

	it('puts one id on the panel and points the trigger at it', async () => {
		const { container } = render(BasicMenu);

		await openMenu(container);

		const panel = queryMenu()!;
		expect(panel.id).not.toBe('');
		expect(document.querySelectorAll(`[id="${panel.id}"]`)).toHaveLength(1);
		expect(queryTrigger(container).getAttribute('aria-controls')).toBe(panel.id);
	});

	it('opens below the trigger, aligned to its start, by default', async () => {
		createRoomAboveTrigger();
		const { container } = render(BasicMenu);

		await openMenu(container);

		expect([queryMenu()?.dataset.side, queryMenu()?.dataset.align]).toStrictEqual([
			'bottom',
			'start'
		]);
	});

	it('wears the shared focus ring on the trigger', async () => {
		const { container } = render(BasicMenu);
		// The `button` class applies focus-ring too, so drop it to measure the trigger's own ring.
		queryTrigger(container).classList.remove('button');
		queryLabeledButton(container, 'Outside').focus();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryTrigger(container)));
		const style = getComputedStyle(queryTrigger(container));
		expect(style.outlineStyle, 'the keyboard-focused trigger draws an outline').toBe('solid');
		expect(style.outlineWidth).toBe('2px');
	});

	it('opens on ArrowDown from the focused trigger and focuses the first item', async () => {
		const { container } = render(BasicMenu);
		queryTrigger(container).focus();

		await userEvent.keyboard('{ArrowDown}');

		await vi.waitFor(() => expect(queryMenu()).toBeTruthy());
		await waitForFocused('New');
	});

	it('moves between items with ArrowDown and ArrowUp', async () => {
		const { container } = render(BasicMenu);
		await openOnFirstItem(container);

		await userEvent.keyboard('{ArrowDown}');
		await waitForFocused('Open');

		await userEvent.keyboard('{ArrowUp}');
		await waitForFocused('New');
	});

	it('wraps from the last item to the first, the bits-ui `loop` default', async () => {
		const { container } = render(BasicMenu);
		await openOnFirstItem(container);
		await userEvent.keyboard('{End}');
		await waitForFocused('Delete');

		await userEvent.keyboard('{ArrowDown}');

		await waitForFocused('New');
	});

	it('moves to the last enabled item on End and the first on Home', async () => {
		const { container } = render(BasicMenu);
		await openOnFirstItem(container);

		await userEvent.keyboard('{End}');
		await waitForFocused('Delete');

		await userEvent.keyboard('{Home}');
		await waitForFocused('New');
	});

	it('closes on Escape and returns focus to the trigger', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(document.activeElement).toBe(queryTrigger(container));
	});

	it('focuses the matching item when typing its first letter', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		await userEvent.keyboard('r');

		await waitForFocused('Rename');
	});

	it('skips the disabled item when navigating by arrow', async () => {
		const { container } = render(BasicMenu);
		await openOnFirstItem(container);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await waitForFocused('Rename');

		await userEvent.keyboard('{ArrowDown}');

		await waitForFocused('Delete');
	});

	it('does not activate the disabled item on Enter after hovering it', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		await userEvent.hover(queryItem('Share'));
		await userEvent.keyboard('{Enter}');

		expect(readLog(container)).toBe('');
		expect(queryMenu()).toBeTruthy();
	});

	it('activates the focused item on Enter and closes', async () => {
		const { container } = render(BasicMenu);
		await openOnFirstItem(container);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await waitForFocused('Rename');

		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readLog(container)).toBe('Rename');
	});

	it('activates an item on click and closes', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		await userEvent.click(queryItem('New'));

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readLog(container)).toBe('New');
	});

	it.each([
		{ variant: 'default', name: 'New' },
		{ variant: 'danger', name: 'Delete' }
	])('marks a $variant item with data-variant', async ({ variant, name }) => {
		const { container } = render(BasicMenu);

		await openMenu(container);

		expect(queryItem(name).dataset.variant).toBe(variant);
	});

	it.each([
		{ variant: 'default', name: 'New', utility: 'text-default' },
		{ variant: 'danger', name: 'Delete', utility: 'text-danger-dark' }
	])('paints a $variant item with $utility', async ({ name, utility }) => {
		const { container } = render(BasicMenu);

		await openMenu(container);

		expect(readTextColor(queryItem(name))).toBe(resolveUtilityColor(utility, 'color'));
	});

	it.each([
		{ variant: 'default', name: 'New', utility: 'bg-light' },
		{ variant: 'danger', name: 'Delete', utility: 'bg-danger-light' }
	])('fills a highlighted $variant item with $utility', async ({ name, utility }) => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		queryItem(name).focus();

		await vi.waitFor(() =>
			expect(queryItem(name).hasAttribute('data-highlighted'), 'item highlighted').toBe(true)
		);

		expect(readBackgroundColor(queryItem(name))).toBe(
			resolveUtilityColor(utility, 'backgroundColor')
		);
	});

	it('closes on a press outside the menu', async () => {
		const { container } = render(BasicMenu);
		await openMenu(container);

		await userEvent.click(document.documentElement);

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
	});

	it('two-way: opening and closing write to the owner', async () => {
		const { container } = render(BasicMenu);

		await openMenu(container);
		await vi.waitFor(() => expect(readOwner(container), 'owner after opening').toBe('true'));

		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(readOwner(container), 'owner after closing').toBe('false'));
	});

	it('controlled: a setter that vetoes closing keeps the menu open', async () => {
		const { container } = render(ControlledMenu);
		await userEvent.click(container.querySelector('input[type="checkbox"]')!);
		await openMenu(container);

		await userEvent.keyboard('{Escape}');

		expect(readOwner(container)).toBe('true');
		expect(queryMenu()).toBeTruthy();
	});

	it('controlled: a setter that accepts closing closes the menu', async () => {
		const { container } = render(ControlledMenu);
		await openMenu(container);
		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readOwner(container)).toBe('false');
	});
});
