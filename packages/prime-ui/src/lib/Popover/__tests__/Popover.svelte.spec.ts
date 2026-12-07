import { type ComponentProps, createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	readBoxShadow,
	resolveUtilityColor,
	resolveUtilityShape,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryCloseButton, queryDialog } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import { Popover } from '../popover.ts';
import BoundPopover from './fixtures/BoundPopover.svelte';
import ControlledPopover from './fixtures/ControlledPopover.svelte';
import TextClosePopover from './fixtures/TextClosePopover.svelte';
import UndefinedPopover from './fixtures/UndefinedPopover.svelte';

const ICON_BUTTON_SQUARE_PX = 30;
const VETOED_OPEN_SETTLE_MS = 100;
function queryTrigger(container: Element) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === 'Open'
	)!;
}

function queryOutsideButton(container: Element) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === 'Outside'
	)!;
}

function queryNameField() {
	return queryDialog()!.querySelector<HTMLInputElement>('input[aria-label="Name"]')!;
}

async function openPopover(container: Element) {
	await userEvent.click(queryTrigger(container));
	await vi.waitFor(() => expect(queryDialog()).toBeTruthy());
}

afterEach(async () => {
	if (queryDialog()) await userEvent.keyboard('{Escape}');
});

describe('Popover', () => {
	it('is closed by default', () => {
		const { container } = render(BoundPopover);

		expect(queryDialog()).toBeNull();
		expect(readOwner(container)).toBe('false');
	});

	it('opens on trigger click with role dialog', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		expect(queryDialog()?.textContent).toContain('Details');
		expect(queryDialog()?.getAttribute('aria-label')).toBe('Details');
		expect(queryTrigger(container).dataset.state).toBe('open');
	});

	it('wears the popover shadow token', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		const expected = resolveUtilityShape('shadow-popover', 'boxShadow');
		expect(expected, 'the theme defines a popover shadow').not.toBe('none');
		expect(readBoxShadow(queryDialog()!)).toBe(expected);
	});

	it('renders no forcemount attribute on any element while open', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		expect(queryDialog()?.textContent).toContain('Details');
		expect(document.querySelector('[forcemount]')).toBeNull();
	});

	it('wears the shared focus ring on the trigger', () => {
		const { container } = render(BoundPopover);

		expect(queryTrigger(container).classList.contains('focus-ring'), 'wears focus-ring').toBe(true);
	});

	it('moves focus to the first control in the panel on open', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		await vi.waitFor(() => expect(document.activeElement).toBe(queryNameField()));
	});

	it.each([
		{
			key: 'Tab',
			press: '{Tab}',
			from: queryCloseButton,
			to: queryOutsideButton,
			lands: 'the control after the trigger'
		},
		{
			key: 'Shift+Tab',
			press: '{Shift>}{Tab}{/Shift}',
			from: queryNameField,
			to: queryTrigger,
			lands: 'the trigger'
		}
	])('moves $key out of the panel to $lands', async ({ press, from, to }) => {
		const { container } = render(BoundPopover);
		await openPopover(container);
		from().focus();

		await userEvent.keyboard(press);

		expect(document.activeElement).toBe(to(container));
	});

	it('closes on Escape and returns focus to the trigger', async () => {
		const { container } = render(BoundPopover);
		await openPopover(container);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryDialog()).toBeNull());
		expect(document.activeElement).toBe(queryTrigger(container));
	});

	it('closes on an outside press and returns focus to the trigger', async () => {
		const { container } = render(BoundPopover);
		await openPopover(container);

		await userEvent.click(queryOutsideButton(container));

		await vi.waitFor(() => expect(queryDialog()).toBeNull());
		await vi.waitFor(() => expect(document.activeElement).toBe(queryTrigger(container)));
	});

	it('closes from Popover.Close', async () => {
		const { container } = render(BoundPopover);
		await openPopover(container);

		await userEvent.click(queryCloseButton());

		await vi.waitFor(() => expect(queryDialog()).toBeNull());
	});

	it('renders Popover.Close as an icon button named Close', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		await expect.element(page.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
		expect(readTextColor(queryCloseButton()), 'paints the icon-button text color').toBe(
			resolveUtilityColor('icon-button', 'color')
		);
	});

	it('a close given children paints the consumer class instead of the icon button', async () => {
		const { container } = render(TextClosePopover);
		await openPopover(container);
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
		const { container } = render(TextClosePopover, { props: { label } });

		await openPopover(container);

		await expect.element(page.getByRole('button', { name, exact: true })).toBeVisible();
	});

	it('stacks the panel on the popover layer', async () => {
		const { container } = render(BoundPopover);
		await openPopover(container);

		expect(getComputedStyle(queryDialog()!).zIndex).toBe('1200');
	});

	it.each([
		{ side: 'top', align: 'start' },
		{ side: 'right', align: 'end' },
		{ side: 'bottom', align: 'center' }
	] as const)('places the panel at side $side, align $align', async (placement) => {
		const { container } = render(BoundPopover, { props: { placement } });

		await openPopover(container);

		await vi.waitFor(() => {
			const panel = queryDialog()!;
			expect(panel.dataset.side).toBe(placement.side);
			expect(panel.dataset.align).toBe(placement.align);
		});
	});

	it('keeps the page scrollable while open', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);

		expect(getComputedStyle(document.body).overflow).toBe('visible');
		expect(getComputedStyle(document.documentElement).overflow).toBe('visible');
	});

	it('two-way: opening and closing write to the owner', async () => {
		const { container } = render(BoundPopover);

		await openPopover(container);
		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));

		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(readOwner(container)).toBe('false'));
	});

	it('controlled: a setter that declines keeps it closed', async () => {
		const { container } = render(ControlledPopover, { props: { accept: false } });

		await userEvent.click(queryTrigger(container));
		await new Promise((resolve) => setTimeout(resolve, VETOED_OPEN_SETTLE_MS));

		expect(readOwner(container)).toBe('false');
		expect(queryDialog()).toBeNull();
	});

	it('controlled: a setter that accepts opens it', async () => {
		const { container } = render(ControlledPopover, { props: { accept: true } });

		await openPopover(container);

		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));
	});

	it('renders and opens from undefined state', async () => {
		const { container } = render(UndefinedPopover);
		expect(readOwner(container)).toBe('undefined');

		await openPopover(container);

		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));
	});

	it('requires a name on an icon-only Popover.Close by type', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Cancel</span>' }));
		// @ts-expect-error an icon-only close requires a name
		const unnamed: ComponentProps<typeof Popover.Close> = {};
		// @ts-expect-error a close takes one name, not two
		const twice: ComponentProps<typeof Popover.Close> = { label: 'Close', 'aria-label': 'Close' };
		const named: ComponentProps<typeof Popover.Close> = { label: 'Close' };
		const withChildren: ComponentProps<typeof Popover.Close> = { children };

		expect([unnamed, twice, named, withChildren]).toHaveLength(4);
	});

	it('requires a name on Popover.Content by type', () => {
		// @ts-expect-error a popover panel requires a name
		const unnamed: ComponentProps<typeof Popover.Content> = {};
		// @ts-expect-error a popover panel takes one name, not two
		const twice: ComponentProps<typeof Popover.Content> = {
			label: 'Details',
			'aria-label': 'Details'
		};

		expect([unnamed, twice]).toHaveLength(2);
	});
});
