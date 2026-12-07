import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { addOutsideInput } from '../../../../test/outside-input.ts';
import { readLog, readOwner } from '../../../../test/readouts.ts';
import BasicContextMenu from './fixtures/BasicContextMenu.svelte';

const CLOSE_SETTLE_MS = 400;

const POINTER_TOLERANCE_PX = 8;

const IGNORED_OPEN_WAIT_MS = 100;

function queryArea(container: Element) {
	return container.querySelector('[data-testid="area"]')!;
}

function queryMenu() {
	return document.querySelector('[role="menu"]');
}

function rightClick(container: Element) {
	const rect = queryArea(container).getBoundingClientRect();
	const clientX = rect.left + rect.width / 2;
	const clientY = rect.top + rect.height / 2;
	queryArea(container).dispatchEvent(
		new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX, clientY })
	);

	return { clientX, clientY };
}

function queryLabeledItem(label: string) {
	return [...document.querySelectorAll('[role="menuitem"]')].find(
		(item) => item.textContent?.trim() === label
	)!;
}

afterEach(async () => {
	if (queryMenu()) await userEvent.keyboard('{Escape}');
});

afterEach(() => {
	document.querySelectorAll('input[aria-label="Outside"]').forEach((input) => input.remove());
});

describe('ContextMenu', () => {
	it('closes on a press outside that does not reach the input, leaving focus on body', async () => {
		const { container } = render(BasicContextMenu);
		rightClick(container);
		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());
		const input = addOutsideInput();

		await userEvent.click(input, { force: true });

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		await new Promise((resolve) => setTimeout(resolve, CLOSE_SETTLE_MS));
		expect(document.activeElement).toBe(document.body);
	});

	it('is closed by default', () => {
		const { container } = render(BasicContextMenu);

		expect(queryMenu()).toBeNull();
		expect(readOwner(container)).toBe('false');
	});

	it('puts one id on the panel', async () => {
		const { container } = render(BasicContextMenu);

		rightClick(container);
		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());

		const panel = queryMenu()!;
		expect(panel.id).not.toBe('');
		expect(document.querySelectorAll(`[id="${panel.id}"]`)).toHaveLength(1);
	});

	it('opens on right-click', async () => {
		const { container } = render(BasicContextMenu);

		rightClick(container);

		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());
		expect(readOwner(container)).toBe('true');
	});

	it('opens at the pointer', async () => {
		const { container } = render(BasicContextMenu);

		const { clientX, clientY } = rightClick(container);

		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());
		await vi.waitFor(() => {
			const rect = queryMenu()!.getBoundingClientRect();
			expect(rect.left).toBeGreaterThanOrEqual(clientX);
			expect(rect.left).toBeLessThanOrEqual(clientX + POINTER_TOLERANCE_PX);
			expect(rect.top).toBeGreaterThanOrEqual(clientY);
			expect(rect.top).toBeLessThanOrEqual(clientY + POINTER_TOLERANCE_PX);
		});
	});

	it('does not open on a left click', async () => {
		const { container } = render(BasicContextMenu);

		await userEvent.click(queryArea(container));

		expect(queryMenu()).toBeNull();
		expect(readOwner(container)).toBe('false');
	});

	it('closes on Escape', async () => {
		const { container } = render(BasicContextMenu);
		rightClick(container);
		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readOwner(container)).toBe('false');
	});

	it('closes on an outside click', async () => {
		const { container } = render(BasicContextMenu);
		rightClick(container);
		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());

		const outside = container.querySelector('button')!;
		for (const type of ['pointerdown', 'pointerup', 'click']) {
			outside.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true }));
		}

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readOwner(container)).toBe('false');
	});

	it('logs and closes when an item is clicked', async () => {
		const { container } = render(BasicContextMenu);
		rightClick(container);
		await vi.waitFor(() => expect(queryLabeledItem('Copy')).toBeTruthy());

		await userEvent.click(queryLabeledItem('Copy'));

		await vi.waitFor(() => expect(queryMenu()).toBeNull());
		expect(readLog(container)).toBe('Copy');
		expect(readOwner(container)).toBe('false');
	});

	it('activates the first item from the keyboard', async () => {
		const { container } = render(BasicContextMenu);
		rightClick(container);
		await vi.waitFor(() => expect(queryMenu()).not.toBeNull());

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(readLog(container)).toBe('Copy'));
	});

	it('ignores right-clicks when disabled', async () => {
		const { container } = render(BasicContextMenu, { disabled: true });

		rightClick(container);
		await new Promise((resolve) => setTimeout(resolve, IGNORED_OPEN_WAIT_MS));

		expect(queryMenu()).toBeNull();
		expect(readOwner(container)).toBe('false');
	});
});
