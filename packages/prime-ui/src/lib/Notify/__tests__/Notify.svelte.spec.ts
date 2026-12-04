import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { emulateReducedMotion } from '../../../../test/reduced-motion.ts';
import { allowTransitions, blockTransitions } from '../../../../test/transitions.ts';
import Notify from '../Notify.svelte';
import NotifyHost from './fixtures/NotifyHost.svelte';

const LONG_DURATION_MS = 3000;

function queryRegion() {
	return document.querySelector<HTMLElement>('[data-scope="toast"][data-part="group"]')!;
}

function queryItems() {
	return [...queryRegion().querySelectorAll<HTMLElement>('[data-part="root"]')];
}

function readTitle(item: HTMLElement) {
	return item.querySelector('.banner-title')?.textContent;
}

function readRemaining(item: HTMLElement) {
	return Number(item.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow'));
}

function wait(milliseconds: number) {
	return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

async function create(container: Element, testId: string) {
	await userEvent.click(container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!);
}

async function waitForFirstItem() {
	await vi.waitFor(() => expect(queryItems()).toHaveLength(1));
	return queryItems()[0];
}

afterEach(async () => {
	blockTransitions();
	await emulateReducedMotion('no-preference');
});

describe('Notify', () => {
	it('passes extra attributes to the region', () => {
		render(NotifyHost);

		expect(queryRegion().getAttribute('data-testid')).toBe('region');
		expect(queryRegion().getAttribute('id')).toMatch(/^toast-group:/);
	});

	it('adds no tone text of its own', async () => {
		const { container } = render(NotifyHost);
		await create(container, 'danger');

		const item = await waitForFirstItem();

		expect(item.querySelector('.sr-only')).toBeNull();
	});

	it.each([
		{ preference: 'no-preference', property: 'translate, scale, opacity' },
		{ preference: 'reduce', property: 'opacity' }
	] as const)(
		'transitions $property under prefers-reduced-motion: $preference',
		async ({ preference, property }) => {
			allowTransitions();
			await emulateReducedMotion(preference);
			const { container } = render(NotifyHost);
			await create(container, 'info');

			const item = await waitForFirstItem();

			expect(getComputedStyle(item).transitionProperty).toBe(property);
		}
	);

	it('names the region before any notification arrives', () => {
		render(NotifyHost);

		expect(queryRegion().getAttribute('aria-label')).toBe('Notifications, top-end (alt+T)');
	});

	it.each([
		{ testId: 'info', role: 'status', title: 'Deployed' },
		{ testId: 'danger', role: 'alert', title: 'Failed to publish' }
	])('shows a $testId notification in a $role item', async ({ testId, role, title }) => {
		const { container } = render(NotifyHost);
		await create(container, testId);

		const item = await waitForFirstItem();

		expect(item.getAttribute('role')).toBe(role);
		expect(readTitle(item)).toBe(title);
	});

	it('shows the description under the title', async () => {
		const { container } = render(NotifyHost);
		await create(container, 'danger');

		const item = await waitForFirstItem();

		expect(item.querySelector('.banner-description')?.textContent?.trim()).toBe(
			'The module is unreachable.'
		);
	});

	it('counts the progress bar down while the timer runs', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'info');
		const item = await waitForFirstItem();
		const atCreation = readRemaining(item);

		await wait(200);

		expect(readRemaining(item)).toBeLessThan(atCreation);
	});

	it('holds the progress bar while the region is hovered and resumes after', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'info');
		const item = await waitForFirstItem();

		await userEvent.hover(item);
		await vi.waitFor(() => expect(item.hasAttribute('data-paused')).toBe(true));
		const held = readRemaining(item);
		await wait(200);

		expect(readRemaining(item)).toBe(held);

		await userEvent.unhover(item);

		await vi.waitFor(() => expect(readRemaining(item)).toBeLessThan(held));
	});

	it('shows a spinner and no progress bar while pending', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'pending');

		const item = await waitForFirstItem();

		expect(item.querySelector('.banner-chip .progress-dots')).toBeTruthy();
		expect(item.querySelector('[role="progressbar"]')).toBeNull();
	});

	it('removes the item through Banner.Close and calls onDismiss once', async () => {
		const onDismiss = vi.fn();
		const { container } = render(NotifyHost, { props: { onDismiss } });
		await create(container, 'dismissable');
		const item = await waitForFirstItem();

		await userEvent.click(item.querySelector<HTMLElement>('button[aria-label="Dismiss"]')!);

		await vi.waitFor(() => expect(queryItems()).toHaveLength(0));
		await vi.waitFor(() => expect(onDismiss).toHaveBeenCalledOnce());
	});

	it('dismisses on Escape with focus inside', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'info');
		const item = await waitForFirstItem();

		item.focus();
		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryItems()).toHaveLength(0));
	});

	it('wears the focus ring on each notification', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });

		await create(container, 'info');

		const item = await waitForFirstItem();
		item.focus();
		await userEvent.keyboard('{Shift}');

		expect(document.activeElement).toBe(item);
		const style = getComputedStyle(item);
		expect(style.outlineStyle, 'the focused notification draws an outline').toBe('solid');
		expect(style.outlineWidth).toBe('2px');
	});

	it('throws when rendered outside provideNotify', () => {
		expect(() => render(Notify)).toThrow('useNotify() needs a provideNotify() above it');
	});

	it.each(['info', 'danger'])(
		'carries one live-region role on a %s notification, the item itself',
		async (testId) => {
			const { container } = render(NotifyHost);
			await create(container, testId);
			const item = await waitForFirstItem();

			const liveRegions = queryRegion().querySelectorAll('[role="status"], [role="alert"]');

			expect([...liveRegions]).toEqual([item]);
		}
	);

	it('starts the countdown when an update takes a notification out of pending', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'resolve-pending');
		const item = await waitForFirstItem();

		expect(item.querySelector('.banner-chip .progress-dots')).toBeNull();
		expect(item.querySelector('[role="progressbar"]')).toBeTruthy();
	});

	it('shows progress along the bottom of a pending notification and takes updates to it', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'progress');
		const item = await waitForFirstItem();

		expect(item.querySelector('.banner-chip .progress-dots')).toBeTruthy();
		expect(item.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('60');
	});

	it('keeps a persisted notification open when an update changes its variant', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'resolve-persisted');
		const item = await waitForFirstItem();

		expect(item.getAttribute('data-type')).toBe('success');
		expect(item.querySelector('[role="progressbar"]')).toBeNull();
	});

	it('renders the actions snippet in the banner action row', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'actions');
		const item = await waitForFirstItem();

		expect(item.querySelector('.banner-actions [data-testid="view"]')?.textContent).toBe('View');
	});

	it('lists the newest notification first', async () => {
		const { container } = render(NotifyHost, { props: { duration: LONG_DURATION_MS } });
		await create(container, 'info');
		await create(container, 'danger');

		await vi.waitFor(() => expect(queryItems()).toHaveLength(2));

		expect(queryItems().map(readTitle)).toEqual(['Failed to publish', 'Deployed']);
	});
});
