import { type ComponentProps, createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryButton, queryCloseButton, queryDialog } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import { Takeover } from '../takeover.ts';
import BoundTakeover from './fixtures/BoundTakeover.svelte';
import TextCloseTakeover from './fixtures/TextCloseTakeover.svelte';
import UndefinedTakeover from './fixtures/UndefinedTakeover.svelte';

const ICON_BUTTON_SQUARE_PX = 30;

async function openTakeover(container: Element) {
	await userEvent.click(queryButton(container));
	await vi.waitFor(() => expect(queryDialog(), 'sheet opened').toBeTruthy());
}

afterEach(async () => {
	if (queryDialog()) await userEvent.keyboard('{Escape}');
	await vi.waitFor(() => expect(queryDialog()).toBeNull());
});

describe('Takeover', () => {
	it('is closed by default', () => {
		render(BoundTakeover);

		expect(queryDialog()).toBeNull();
	});

	it('opens on trigger click as a modal dialog labeled by its title', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		expect(queryDialog()!.getAttribute('aria-modal')).toBe('true');
		const title = document.getElementById(queryDialog()!.getAttribute('aria-labelledby')!);
		expect(title?.tagName).toBe('H2');
		expect(title?.textContent).toBe('Settings');
	});

	it('fills the viewport', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		const rect = queryDialog()!.getBoundingClientRect();
		expect(rect.left).toBe(0);
		expect(rect.top).toBe(0);
		expect(rect.width).toBe(window.innerWidth);
		expect(rect.height).toBe(window.innerHeight);
	});

	it('sits on the dialog layer', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		expect(getComputedStyle(queryDialog()!).zIndex, 'the z-dialog layer').toBe('1100');
	});

	it('renders no overlay behind the sheet', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		expect(document.querySelector('[data-dialog-overlay]')).toBeNull();
	});

	it('moves focus into the sheet on open', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		await vi.waitFor(() => expect(document.activeElement).toBe(queryCloseButton()));
	});

	it('closes on Escape', async () => {
		const { container } = render(BoundTakeover);
		await openTakeover(container);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryDialog()).toBeNull());
	});

	it('returns focus to the trigger on close', async () => {
		const { container } = render(BoundTakeover);
		await openTakeover(container);

		await userEvent.click(queryCloseButton());

		await vi.waitFor(() => expect(document.activeElement).toBe(queryButton(container)));
	});

	it('closes from Takeover.Close', async () => {
		const { container } = render(BoundTakeover);
		await openTakeover(container);

		await userEvent.click(queryCloseButton());

		await vi.waitFor(() => expect(queryDialog()).toBeNull());
	});

	it('renders Takeover.Close as an icon button named Close', async () => {
		const { container } = render(BoundTakeover);

		await openTakeover(container);

		await expect.element(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
		expect(readTextColor(queryCloseButton()), 'paints the icon-button text color').toBe(
			resolveUtilityColor('icon-button', 'color')
		);
	});

	it('a close given children paints the consumer class instead of the icon button', async () => {
		const { container } = render(TextCloseTakeover);
		await openTakeover(container);
		const text = [...queryDialog()!.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Cancel'
		)!;

		expect(readBackgroundColor(text), 'paints the consumer button fill').toBe(
			resolveUtilityColor('button', 'backgroundColor')
		);

		expect(readTextColor(text), 'paints the consumer button text color').toBe(
			resolveUtilityColor('button', 'color')
		);

		expect(
			text.offsetWidth,
			'sized by its text, wider than the icon button square'
		).toBeGreaterThan(ICON_BUTTON_SQUARE_PX);
	});

	it.each([
		{ label: undefined, name: 'Cancel' },
		{ label: 'Dismiss', name: 'Dismiss' }
	])('a close given children and aria-label $label is named $name', async ({ label, name }) => {
		const { container } = render(TextCloseTakeover, { props: { label } });

		await openTakeover(container);

		await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
	});

	it('two-way: opening and closing are reflected in the owner', async () => {
		const { container } = render(BoundTakeover);
		expect(readOwner(container), 'starts closed').toBe('false');

		await openTakeover(container);
		await vi.waitFor(() => expect(readOwner(container), 'owner sees the open').toBe('true'));
		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(readOwner(container), 'owner sees the close').toBe('false'));
	});

	it('two-way: renders from undefined state and writes the open state back', async () => {
		const { container } = render(UndefinedTakeover);
		expect(readOwner(container)).toBe('undefined');
		expect(queryDialog()).toBeNull();

		await openTakeover(container);

		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));
	});

	it('requires a name on an icon-only Takeover.Close by type', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Cancel</span>' }));
		// @ts-expect-error an icon-only close requires a name
		const unnamed: ComponentProps<typeof Takeover.Close> = {};
		// @ts-expect-error a close takes one name, not two
		const twice: ComponentProps<typeof Takeover.Close> = { label: 'Close', 'aria-label': 'Close' };
		const named: ComponentProps<typeof Takeover.Close> = { label: 'Close' };
		const withChildren: ComponentProps<typeof Takeover.Close> = { children };

		expect([unnamed, twice, named, withChildren]).toHaveLength(4);
	});
});
