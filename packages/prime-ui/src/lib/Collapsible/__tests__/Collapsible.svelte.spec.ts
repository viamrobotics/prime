import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { readOwner } from '../../../../test/readouts.ts';
import BoundCollapsible from './fixtures/BoundCollapsible.svelte';
import ClassCollapsible from './fixtures/ClassCollapsible.svelte';
import ControlledCollapsible from './fixtures/ControlledCollapsible.svelte';
import IndicatorCollapsible from './fixtures/IndicatorCollapsible.svelte';
import UndefinedCollapsible from './fixtures/UndefinedCollapsible.svelte';

function queryTrigger(container: Element) {
	return container.querySelector<HTMLButtonElement>('[aria-expanded]')!;
}

function queryRegion() {
	return [...document.querySelectorAll('p')].find((p) => p.textContent === 'More settings') ?? null;
}

function queryChevron(container: Element) {
	return queryTrigger(container).querySelector('svg')!;
}

describe('Collapsible', () => {
	it('is closed by default', () => {
		const { container } = render(BoundCollapsible);

		expect(queryTrigger(container).getAttribute('aria-expanded')).toBe('false');
		expect(queryRegion()).toBeNull();
	});

	it('opens on click and links the trigger to the content', async () => {
		const { container } = render(BoundCollapsible);

		await userEvent.click(queryTrigger(container));

		await vi.waitFor(() => expect(queryRegion()).toBeTruthy());
		expect(queryTrigger(container).getAttribute('aria-expanded')).toBe('true');
		const controls = queryTrigger(container).getAttribute('aria-controls')!;
		expect(document.getElementById(controls)?.contains(queryRegion())).toBe(true);
	});

	it('renders the consumer title and subtitle in the trigger', () => {
		const { container } = render(BoundCollapsible);

		expect(queryTrigger(container).textContent).toContain('Advanced');
		expect(queryTrigger(container).textContent).toContain('Extra settings');
	});

	it('two-way: clicks write to the owner and the owner opens it', async () => {
		const { container } = render(BoundCollapsible);

		await userEvent.click(queryTrigger(container));
		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));

		await userEvent.click(queryTrigger(container));
		await vi.waitFor(() => expect(readOwner(container)).toBe('false'));

		const toggle = [...container.querySelectorAll('button')].find(
			(button) => button.textContent === 'Toggle owner'
		)!;

		await userEvent.click(toggle);
		await vi.waitFor(() => expect(queryRegion()).toBeTruthy());
	});

	it.each([
		{ accept: true, expected: 'true' },
		{ accept: false, expected: 'false' }
	])(
		'controlled: a setter with accept $accept leaves the owner $expected',
		async ({ accept, expected }) => {
			const { container } = render(ControlledCollapsible, { props: { accept } });

			await userEvent.click(queryTrigger(container));

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
			expect(queryTrigger(container).getAttribute('aria-expanded')).toBe(expected);
		}
	);

	it('renders and opens from undefined state', async () => {
		const { container } = render(UndefinedCollapsible);
		expect(readOwner(container)).toBe('undefined');

		await userEvent.click(queryTrigger(container));

		await vi.waitFor(() => expect(readOwner(container)).toBe('true'));
	});

	it('disabled disables the trigger', async () => {
		const { container } = render(BoundCollapsible, { props: { disabled: true } });

		expect(queryTrigger(container).disabled).toBe(true);
		await userEvent.click(queryTrigger(container), { force: true }).catch(() => {});
		expect(queryRegion()).toBeNull();
	});

	it('draws a disabled trigger and its chevron disabled, and an enabled one not', () => {
		const disabled = render(BoundCollapsible, { props: { disabled: true } });
		const disabledTrigger = queryTrigger(disabled.container);
		const disabledText = resolveUtilityColor('text-disabled-dark', 'color');

		expect(getComputedStyle(disabledTrigger).cursor).toBe('not-allowed');
		expect(readTextColor(disabledTrigger)).toBe(disabledText);
		expect(readTextColor(queryChevron(disabled.container))).toBe(disabledText);

		const enabled = render(BoundCollapsible);

		expect(getComputedStyle(queryTrigger(enabled.container)).cursor).not.toBe('not-allowed');
		expect(readTextColor(queryTrigger(enabled.container))).not.toBe(disabledText);
		expect(readTextColor(queryChevron(enabled.container))).not.toBe(disabledText);
	});

	it('turns the default chevron when open', async () => {
		const { container } = render(BoundCollapsible);
		expect(getComputedStyle(queryChevron(container)).rotate).toBe('none');

		await userEvent.click(queryTrigger(container));

		await vi.waitFor(() => expect(getComputedStyle(queryChevron(container)).rotate).toBe('180deg'));
	});

	it('fills the width of the root with the trigger', () => {
		const { container } = render(BoundCollapsible);

		const root = queryTrigger(container).parentElement!;
		expect(queryTrigger(container).getBoundingClientRect().width).toBe(
			root.getBoundingClientRect().width
		);
	});

	it.each([
		{ part: 'root', find: (container: Element) => container.firstElementChild! },
		{ part: 'trigger', find: (container: Element) => queryTrigger(container) },
		{ part: 'content', find: () => queryRegion()!.parentElement! }
	])('lands class on the $part', ({ find }) => {
		const { container } = render(ClassCollapsible);

		expect(getComputedStyle(find(container)).paddingTop).toBe('16px');
	});

	it('renders a custom indicator in place of the chevron with the live open state', async () => {
		const { container } = render(IndicatorCollapsible);
		function indicator() {
			return container.querySelector('[data-testid="indicator"]')!;
		}

		expect(queryTrigger(container).querySelector('svg')).toBeNull();
		expect(indicator().textContent).toBe('more');

		await userEvent.click(queryTrigger(container));

		await vi.waitFor(() => expect(indicator().textContent).toBe('less'));
	});

	it.each(['{Enter}', ' '])('toggles with the %j key on the focused trigger', async (key) => {
		const { container } = render(BoundCollapsible);
		queryTrigger(container).focus();

		await userEvent.keyboard(key);
		await vi.waitFor(() => expect(queryRegion()).toBeTruthy());

		await userEvent.keyboard(key);
		await vi.waitFor(() => expect(queryRegion()).toBeNull());
	});

	it('wears the shared focus ring on the trigger', () => {
		const { container } = render(BoundCollapsible);

		expect(queryTrigger(container).classList.contains('focus-ring')).toBe(true);
	});
});
