import type { ComponentProps } from 'svelte';

import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryButton } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import { INTERACTIVE_DESCENDANT_SELECTOR } from '../../interactive-descendant.ts';
import { Tooltip } from '../tooltip.ts';
import AnchoredTooltip from './fixtures/AnchoredTooltip.svelte';
import BoundTooltip from './fixtures/BoundTooltip.svelte';
import ControlledTooltip from './fixtures/ControlledTooltip.svelte';
import FocusableChildTooltip from './fixtures/FocusableChildTooltip.svelte';
import HoverOnlyTooltip from './fixtures/HoverOnlyTooltip.svelte';
import IconTriggerTooltip from './fixtures/IconTriggerTooltip.svelte';
import TabOrderTooltip from './fixtures/TabOrderTooltip.svelte';
import UndefinedTooltip from './fixtures/UndefinedTooltip.svelte';

const CHANGE_WOULD_SHOW_WITHIN_MS = 100;

const POLL_TIMEOUT_MS = 1000;

const DELAY_UNDER_POLL_MS = 250;

const DELAY_OVER_POLL_MS = 5000;

function queryTooltip() {
	return document.querySelector<HTMLElement>('[role="tooltip"]');
}

function waitForSettle() {
	return new Promise((resolve) => setTimeout(resolve, CHANGE_WOULD_SHOW_WITHIN_MS));
}

afterEach(async () => {
	if (queryTooltip()) await userEvent.keyboard('{Escape}');
	await userEvent.unhover(document.body);
});

describe('Tooltip', () => {
	it('hover opens it only after openDelay has passed', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: DELAY_UNDER_POLL_MS } });

		await userEvent.hover(queryButton(container));
		expect(queryTooltip(), 'still closed right after the pointer arrives').toBeNull();

		await expect.poll(queryTooltip, { timeout: POLL_TIMEOUT_MS }).not.toBeNull();
		expect(queryTooltip()?.textContent).toBe('Copy to clipboard');
	});

	it('focusing the control inside opens it without waiting for openDelay', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: DELAY_OVER_POLL_MS } });

		queryButton(container).focus();

		await expect.poll(queryTooltip, { timeout: POLL_TIMEOUT_MS }).not.toBeNull();
	});

	it('Escape closes it', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		queryButton(container).focus();
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.keyboard('{Escape}');

		await expect.poll(queryTooltip).toBeNull();
	});

	it('moving focus off the control closes it', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		queryButton(container).focus();
		await expect.poll(queryTooltip).not.toBeNull();

		queryButton(container).blur();

		await expect.poll(queryTooltip).toBeNull();
	});

	it('the pointer leaving the trigger closes it', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		await userEvent.hover(queryButton(container));
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.unhover(queryButton(container));

		await expect.poll(queryTooltip).toBeNull();
	});

	it('the pointer moving onto the content keeps it open by default', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		await userEvent.hover(queryButton(container));
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.hover(queryTooltip()!);
		await waitForSettle();

		expect(queryTooltip(), 'still open under the pointer').not.toBeNull();
	});

	it('the pointer leaving the trigger closes it when not interactive', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0, interactive: false } });
		await userEvent.hover(queryButton(container));
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.unhover(queryButton(container));

		await expect.poll(queryTooltip).toBeNull();
	});

	it('clicking the trigger closes it by default', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		await userEvent.hover(queryButton(container));
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.click(queryButton(container));

		await expect.poll(queryTooltip).toBeNull();
	});

	it('stays open through a click when closeOnClick is false, and Escape still closes it', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0, closeOnClick: false } });
		await userEvent.hover(queryButton(container));
		await expect.poll(queryTooltip).not.toBeNull();

		await userEvent.click(queryButton(container));
		await waitForSettle();
		expect(queryTooltip(), 'after the click').not.toBeNull();

		await userEvent.keyboard('{Escape}');
		await expect.poll(queryTooltip).toBeNull();
	});

	it('does not open while disabled', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0, disabled: true } });

		queryButton(container).focus();
		await userEvent.hover(queryButton(container));
		await waitForSettle();

		expect(queryTooltip()).toBeNull();
	});

	it('stacks the label on the tooltip layer', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		queryButton(container).focus();
		await expect.poll(queryTooltip).not.toBeNull();

		expect(getComputedStyle(queryTooltip()!).zIndex).toBe('1400');
	});

	it('paints the label on a dark background in white text', async () => {
		const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
		queryButton(container).focus();
		await expect.poll(queryTooltip).not.toBeNull();

		expect(readBackgroundColor(queryTooltip()!)).toBe(
			resolveUtilityColor('bg-gray-9', 'backgroundColor')
		);

		expect(readTextColor(queryTooltip()!)).toBe(resolveUtilityColor('text-white', 'color'));
	});

	describe('the wrapper span', () => {
		it('names the content on the inner control while open, and not on the span', async () => {
			const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
			const span = queryButton(container).parentElement!;
			expect(queryButton(container).hasAttribute('aria-describedby'), 'closed').toBe(false);

			queryButton(container).focus();
			await expect.poll(queryTooltip).not.toBeNull();

			expect(queryTooltip()!.id).not.toBe('');
			expect(queryButton(container).getAttribute('aria-describedby')).toBe(queryTooltip()!.id);
			expect(span.hasAttribute('aria-describedby'), 'span carries no aria-describedby').toBe(false);
			expect(span.hasAttribute('tabindex'), 'span is not a tab stop').toBe(false);
		});

		it('takes the description back off the control once closed', async () => {
			const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
			queryButton(container).focus();
			await expect.poll(queryTooltip).not.toBeNull();

			await userEvent.keyboard('{Escape}');

			await expect.poll(() => queryButton(container).hasAttribute('aria-describedby')).toBe(false);
		});

		it('is skipped by Tab, which lands on the control inside and opens the tooltip', async () => {
			const { container } = render(TabOrderTooltip);
			container.querySelector('input')!.focus();

			await userEvent.tab();

			expect(document.activeElement).toBe(queryButton(container));
			await expect.poll(queryTooltip).not.toBeNull();
		});

		it('opens on focus and names itself on an icon given an aria-label and tabindex', async () => {
			const { container } = render(IconTriggerTooltip);
			const icon = container.querySelector('svg')!;

			await userEvent.tab();

			expect(document.activeElement).toBe(icon);
			await expect.poll(queryTooltip).not.toBeNull();
			expect(icon.getAttribute('role')).toBe('img');
			expect(icon.getAttribute('aria-describedby')).toBe(queryTooltip()!.id);
		});

		it.each(['select', 'textarea', 'summary', 'contenteditable'] as const)(
			'names the content on a focused %s child while open',
			async (child) => {
				const { container } = render(FocusableChildTooltip, { props: { child } });
				const control = container.querySelector<HTMLElement>('[data-testid="control"]')!;

				control.focus();

				await expect.poll(queryTooltip).not.toBeNull();
				expect(document.activeElement).toBe(control);
				expect(control.getAttribute('aria-describedby')).toBe(queryTooltip()!.id);
			}
		);

		it('opens on hover alone when nothing inside it is focusable', async () => {
			const { container } = render(HoverOnlyTooltip);
			const trigger = container.querySelector<HTMLElement>('[data-testid="trigger"]')!;
			expect(trigger.querySelector(INTERACTIVE_DESCENDANT_SELECTOR)).toBeNull();

			await userEvent.hover(trigger);

			await expect.poll(queryTooltip).not.toBeNull();
			expect(trigger.hasAttribute('aria-describedby'), 'span carries no aria-describedby').toBe(
				false
			);
		});
	});

	describe('side', () => {
		it.each(['top', 'right', 'bottom', 'left'] as const)(
			'places the content on the %s side',
			async (side) => {
				const { container } = render(BoundTooltip, { props: { openDelay: 0, side } });

				queryButton(container).focus();

				await expect.poll(() => queryTooltip()?.getAttribute('data-side')).toBe(side);
			}
		);

		it('names the side prop side, not placement, by type', () => {
			// @ts-expect-error the content takes side, the name every floating panel uses
			const placed: ComponentProps<typeof Tooltip.Content> = { placement: 'right' };
			const sided: ComponentProps<typeof Tooltip.Content> = { side: 'right' };

			expect([placed, sided]).toHaveLength(2);
		});
	});

	describe('anchor', () => {
		function readCenter(element: Element | null) {
			if (!element) throw new Error('No element to measure');
			const { left, width } = element.getBoundingClientRect();
			return left + width / 2;
		}

		it.each([
			{ isAnchored: true, target: 'the anchor inside the trigger', selector: 'input' },
			{ isAnchored: false, target: 'the trigger by default', selector: '[data-testid="trigger"]' }
		])('centers the label on $target', async ({ isAnchored, selector }) => {
			const { container } = render(AnchoredTooltip, { props: { isAnchored } });

			container.querySelector('input')?.focus();

			await expect
				.poll(() => readCenter(queryTooltip()))
				.toBeCloseTo(readCenter(container.querySelector(selector)), 0);
		});

		it('opens from a part of the trigger outside the anchor', async () => {
			const { container } = render(AnchoredTooltip, { props: { isAnchored: true } });

			await userEvent.hover(container.querySelector('label')!);

			await expect.poll(queryTooltip).not.toBeNull();
		});
	});

	describe('binding', () => {
		it('two-way: the owner follows the tooltip open and closed', async () => {
			const { container } = render(BoundTooltip, { props: { openDelay: 0 } });
			expect(readOwner(container)).toBe('false');

			queryButton(container).focus();
			await expect.poll(() => readOwner(container)).toBe('true');

			await userEvent.keyboard('{Escape}');
			await expect.poll(() => readOwner(container)).toBe('false');
		});

		it('two-way: opens from undefined state and writes the result back', async () => {
			const { container } = render(UndefinedTooltip);
			expect(readOwner(container)).toBe('undefined');

			queryButton(container).focus();

			await expect.poll(() => readOwner(container)).toBe('true');
			expect(queryTooltip()).not.toBeNull();
		});

		it.each([
			{ accept: false, opens: false },
			{ accept: true, opens: true }
		])('controlled: accept=$accept, opens=$opens', async ({ accept, opens }) => {
			const { container } = render(ControlledTooltip, { props: { accept } });

			queryButton(container).focus();
			await waitForSettle();

			expect(readOwner(container)).toBe(String(opens));
			expect(queryTooltip() !== null, 'tooltip rendered').toBe(opens);
		});
	});
});
