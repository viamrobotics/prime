import { mdiAlert, mdiAlertCircle, mdiCheckCircle, mdiInformation } from '@mdi/js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { emulateReducedMotion } from '../../../../test/reduced-motion.ts';
import { allowTransitions, blockTransitions } from '../../../../test/transitions.ts';
import Toast from '../Toast.svelte';
import ToastHost from './fixtures/ToastHost.svelte';

const HOLD_OPEN = 60_000;
const SHORT_DURATION = 600;
const PAST_SHORT_DURATION = 1200;
const REMOVAL_TIMEOUT = 3000;
const TOAST_WIDTH_PX = 320;

function queryTrigger(container: Element, testId: string) {
	return container.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!;
}

function queryRegion() {
	return document.querySelector('[data-scope="toast"][data-part="group"]')!;
}

function queryItems() {
	return [...queryRegion().querySelectorAll<HTMLElement>('[data-scope="toast"][data-part="root"]')];
}

async function waitForItem() {
	await vi.waitFor(() => expect(queryItems()).toHaveLength(1));
	return queryItems()[0]!;
}

function waitForNoItems() {
	return vi.waitFor(() => expect(queryItems()).toHaveLength(0), { timeout: REMOVAL_TIMEOUT });
}

afterEach(async () => {
	blockTransitions();
	await emulateReducedMotion('no-preference');
});

describe('Toast', () => {
	it('passes extra attributes to the region', () => {
		render(ToastHost);

		expect(queryRegion().getAttribute('data-testid')).toBe('region');
		expect(queryRegion().getAttribute('id')).toMatch(/^toast-group:/);
	});

	it.each(['info', 'success', 'warning', 'danger'])(
		'adds no text of its own for the %s variant',
		async (variant) => {
			const { container } = render(ToastHost, { duration: HOLD_OPEN });

			await userEvent.click(queryTrigger(container, variant));

			const item = await waitForItem();
			expect(item.querySelector('.sr-only')).toBeNull();
		}
	);

	it.each([
		{ preference: 'no-preference', property: 'translate, scale, opacity' },
		{ preference: 'reduce', property: 'opacity' }
	] as const)(
		'transitions $property under prefers-reduced-motion: $preference',
		async ({ preference, property }) => {
			allowTransitions();
			await emulateReducedMotion(preference);
			const { container } = render(ToastHost, { duration: HOLD_OPEN });
			await userEvent.click(queryTrigger(container, 'info'));

			const item = await waitForItem();

			expect(getComputedStyle(item).transitionProperty).toBe(property);
		}
	);

	it('labels the region', () => {
		render(ToastHost);

		expect(queryRegion().getAttribute('role')).toBe('region');
		expect(queryRegion().getAttribute('aria-label')).toContain('Notifications');
	});

	it.each([
		{ variant: 'info', role: 'status', glyph: mdiInformation },
		{ variant: 'success', role: 'status', glyph: mdiCheckCircle },
		{ variant: 'warning', role: 'alert', glyph: mdiAlert },
		{ variant: 'danger', role: 'alert', glyph: mdiAlertCircle }
	])('$variant is a $role with its glyph and title', async ({ variant, role, glyph }) => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });

		await userEvent.click(queryTrigger(container, variant));

		const item = await waitForItem();
		expect(item.getAttribute('role')).toBe(role);
		expect(item.textContent).toContain(`Title ${variant}`);
		expect(item.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(item.querySelector('svg path')?.getAttribute('d')).toBe(glyph);
	});

	it.each(['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'] as const)(
		'draws a toast at its full width when placed at %s',
		async (placement) => {
			const { container } = render(ToastHost, { props: { duration: HOLD_OPEN, placement } });

			await userEvent.click(queryTrigger(container, 'info'));
			const item = await waitForItem();

			expect(item.getBoundingClientRect().width).toBe(TOAST_WIDTH_PX);
		}
	);

	it('dismisses from its close button', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });
		await userEvent.click(queryTrigger(container, 'info'));
		const item = await waitForItem();

		await userEvent.click(item.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!);

		await waitForNoItems();
	});

	it('dismisses on Escape with focus inside', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });
		await userEvent.click(queryTrigger(container, 'info'));
		const item = await waitForItem();

		item.focus();
		await userEvent.keyboard('{Escape}');

		await waitForNoItems();
	});

	it('dismisses itself after its duration', async () => {
		const { container } = render(ToastHost);

		await userEvent.click(queryTrigger(container, 'info'));
		await waitForItem();

		await waitForNoItems();
	});

	it('holds its timer while the region is hovered and releases it on leave', async () => {
		const { container } = render(ToastHost, { duration: SHORT_DURATION });
		await userEvent.click(queryTrigger(container, 'info'));
		const item = await waitForItem();

		await userEvent.hover(item);
		await new Promise((resolve) => setTimeout(resolve, PAST_SHORT_DURATION));

		expect(queryItems()).toHaveLength(1);
		expect(item.getAttribute('data-state')).toBe('open');

		await userEvent.unhover(item);

		await waitForNoItems();
	});

	it('holds its timer while a toast has focus and releases it on blur', async () => {
		const { container } = render(ToastHost, { duration: SHORT_DURATION });
		await userEvent.click(queryTrigger(container, 'info'));
		const item = await waitForItem();

		item.focus();
		await new Promise((resolve) => setTimeout(resolve, PAST_SHORT_DURATION));

		expect(item.getAttribute('data-state'), 'focused past its duration').toBe('open');

		item.blur();

		await waitForNoItems();
	});

	it('wears the focus ring on each toast', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });

		await userEvent.click(queryTrigger(container, 'info'));

		const item = await waitForItem();
		item.focus();
		await userEvent.keyboard('{Shift}');

		expect(document.activeElement).toBe(item);
		const style = getComputedStyle(item);
		expect(style.outlineStyle, 'the focused toast draws an outline').toBe('solid');
		expect(style.outlineWidth).toBe('2px');
	});

	it('keeps the fields an update leaves out', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });

		await userEvent.click(queryTrigger(container, 'update'));

		const item = await waitForItem();
		expect(item.querySelector('[data-part="title"]')?.textContent).toBe('Uploaded');
		expect(item.querySelector('[data-part="description"]')?.textContent?.trim()).toBe('report.csv');
	});

	it('throws when rendered outside provideToast', () => {
		expect(() => render(Toast)).toThrow('useToast() needs a provideToast() above it');
	});

	it('shows the description', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });

		await userEvent.click(queryTrigger(container, 'action'));

		const item = await waitForItem();
		expect(item.textContent).toContain('report.csv');
	});

	it('runs the action once, then dismisses the toast', async () => {
		let itemsWhenRun = 0;
		const onaction = vi.fn(() => {
			itemsWhenRun = queryItems().length;
		});

		const { container } = render(ToastHost, { duration: HOLD_OPEN, onaction });
		await userEvent.click(queryTrigger(container, 'action'));
		const item = await waitForItem();

		await userEvent.click(
			[...item.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Undo')!
		);

		expect(onaction).toHaveBeenCalledTimes(1);
		expect(itemsWhenRun).toBe(1);
		await waitForNoItems();
	});

	it('lists the newest toast first', async () => {
		const { container } = render(ToastHost, { duration: HOLD_OPEN });

		await userEvent.click(queryTrigger(container, 'pair'));

		await vi.waitFor(() => expect(queryItems()).toHaveLength(2));
		expect(queryItems().map((item) => item.textContent?.trim())).toEqual([
			expect.stringContaining('Second'),
			expect.stringContaining('First')
		]);
	});
});
