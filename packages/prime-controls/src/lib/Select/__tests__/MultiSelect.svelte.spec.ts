import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { MultiSelect } from '../multi-select.ts';
import BoundMultiSelect from './fixtures/BoundMultiSelect.svelte';
import ChildlessMultiSelect from './fixtures/ChildlessMultiSelect.svelte';
import HeldBackChildlessMultiSelect from './fixtures/HeldBackChildlessMultiSelect.svelte';

const MIN_ROW_HEIGHT_PX = 24;
const MAX_ROW_HEIGHT_PX = 28;
const LABEL_GAP_PX = 8;

const trigger = (name = 'Modes') => page.getByRole('combobox', { name });
const option = (name: string) => page.getByRole('option', { name, exact: true });
const owner = (container: Element) => container.querySelector('[data-testid="owner"]')!.textContent;
const listbox = () => document.querySelector('[role="listbox"]');
const rootProperty = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const resolvedFontSize = (size: string) => {
	const node = document.createElement('span');
	node.style.fontSize = size;
	document.body.append(node);
	const resolved = getComputedStyle(node).fontSize;
	node.remove();
	return resolved;
};

afterEach(async () => {
	if (listbox()) await userEvent.keyboard('{Escape}');
});

describe('MultiSelect', () => {
	it('shows the bound labels on the closed trigger', async () => {
		render(BoundMultiSelect);

		await expect.element(trigger()).toHaveTextContent('Move');
	});

	it('adds a picked item to the bound value and keeps the list open', async () => {
		const { container } = render(BoundMultiSelect);

		await trigger().click();
		await option('Scale').click();

		await vi.waitFor(() => expect(owner(container)).toBe('move,scale'));
		await expect.element(option('Rotate')).toBeInTheDocument();
		await expect.element(trigger()).toHaveTextContent('Move, Scale');
	});

	it('removes a picked item when it is picked again', async () => {
		const { container } = render(BoundMultiSelect);

		await trigger().click();
		await option('Move').click();

		await vi.waitFor(() => expect(owner(container)).toBe(''));
	});

	it('does not open when disabled', async () => {
		render(BoundMultiSelect, { props: { disabled: true } });

		await trigger().click({ force: true });

		expect(listbox(), 'the list stays closed').toBeNull();
	});

	it('exposes the same parts as Select', () => {
		expect(Object.keys(MultiSelect).sort()).toEqual(
			[
				'Content',
				'Group',
				'GroupHeading',
				'Item',
				'Items',
				'ScrollDownButton',
				'ScrollUpButton',
				'Trigger',
				'Value',
				'Viewport'
			].sort()
		);
	});

	describe('density', () => {
		it('renders the trigger between 24px and 28px tall in text-xs', () => {
			render(BoundMultiSelect);

			const element = trigger().element();
			const { height } = element.getBoundingClientRect();

			expect(height).toBeGreaterThanOrEqual(MIN_ROW_HEIGHT_PX);
			expect(height).toBeLessThanOrEqual(MAX_ROW_HEIGHT_PX);
			expect(getComputedStyle(element).fontSize).toBe(resolvedFontSize(rootProperty('--text-xs')));
		});

		it('renders an open item between 24px and 28px tall in text-xs', async () => {
			render(BoundMultiSelect);

			await trigger().click();
			const element = option('Rotate').element();
			const { height } = element.getBoundingClientRect();

			expect(height).toBeGreaterThanOrEqual(MIN_ROW_HEIGHT_PX);
			expect(height).toBeLessThanOrEqual(MAX_ROW_HEIGHT_PX);
			expect(getComputedStyle(element).fontSize).toBe(resolvedFontSize(rootProperty('--text-xs')));
		});
	});

	describe('without children', () => {
		it('names the trigger from aria-label and shows the placeholder', async () => {
			render(ChildlessMultiSelect, { props: { naming: { ariaLabel: 'Modes' } } });

			await expect.element(trigger()).toHaveTextContent('Pick modes');
		});

		it('lists one option per item, in order', async () => {
			render(ChildlessMultiSelect, { props: { naming: { ariaLabel: 'Modes' } } });

			await trigger().click();
			await expect.element(option('Move')).toBeInTheDocument();

			const names = [...listbox()!.querySelectorAll('[role="option"]')].map((node) =>
				node.textContent?.trim()
			);
			expect(names).toEqual(['Move', 'Rotate', 'Scale']);
		});

		it('writes each pick to the bound list in the order picked', async () => {
			const { container } = render(ChildlessMultiSelect, {
				props: { naming: { ariaLabel: 'Modes' } }
			});

			await trigger().click();
			await option('Scale').click();
			await option('Move').click();

			await vi.waitFor(() => expect(owner(container)).toBe('scale,move'));
			await expect.element(trigger()).toHaveTextContent('Scale, Move');
		});

		it("fills its container's width", () => {
			const { container } = render(ChildlessMultiSelect, {
				props: { naming: { ariaLabel: 'Modes' } }
			});
			container.style.width = '256px';

			expect(trigger().element().getBoundingClientRect().width).toBe(
				container.getBoundingClientRect().width
			);
		});
	});

	describe('label', () => {
		const HINT = 'Which modes apply';

		it('names the trigger from the visible label, drawn as a control label', async () => {
			render(ChildlessMultiSelect, { props: { naming: { label: 'Modes' } } });

			await expect.element(trigger()).toHaveTextContent('Pick modes');
			await expect.element(page.getByText('Modes', { exact: true })).toHaveClass('control-label');
			expect(page.getByText('Modes', { exact: true }).element().getAttribute('for')).toBe(
				trigger().element().id
			);
		});

		it('sits the trigger 8px after the label, centered on the row', () => {
			render(ChildlessMultiSelect, { props: { naming: { label: 'Modes' } } });

			const label = page.getByText('Modes', { exact: true }).element().getBoundingClientRect();
			const field = trigger().element().getBoundingClientRect();

			expect(field.left - label.right).toBe(LABEL_GAP_PX);
			expect(field.top + field.height / 2).toBeCloseTo(label.top + label.height / 2, 0);
		});

		it('writes each pick to the bound list', async () => {
			const { container } = render(ChildlessMultiSelect, { props: { naming: { label: 'Modes' } } });

			await trigger().click();
			await option('Rotate').click();
			await option('Scale').click();

			await vi.waitFor(() => expect(owner(container)).toBe('rotate,scale'));
		});

		it('names an info button after the label and describes the trigger by the hint', async () => {
			render(ChildlessMultiSelect, { props: { naming: { label: 'Modes', hint: HINT } } });

			await expect.element(page.getByRole('button', { name: 'About Modes' })).toBeInTheDocument();
			expect(page.getByRole('tooltip').query()).toBeNull();
			await expect.element(trigger()).toHaveAccessibleDescription(HINT);
		});

		it('names the info button after the aria-label without a visible label', async () => {
			render(ChildlessMultiSelect, { props: { naming: { ariaLabel: 'Modes', hint: HINT } } });

			await expect.element(page.getByRole('button', { name: 'About Modes' })).toBeInTheDocument();
			await expect.element(trigger()).toHaveAccessibleDescription(HINT);
		});

		it('draws no label without one', () => {
			render(ChildlessMultiSelect, { props: { naming: { ariaLabel: 'Modes' } } });

			expect(document.querySelector('label.control-label')).toBeNull();
		});
	});
});

describe('MultiSelect held back', () => {
	it('a childless MultiSelect puts aria-disabled and the joined aria-describedby on the trigger', async () => {
		render(HeldBackChildlessMultiSelect);

		const held = page.getByRole('combobox', { name: 'Modes' });
		await expect.element(held).toHaveAttribute('aria-disabled', 'true');
		const ids = held.element().getAttribute('aria-describedby')?.split(' ');
		expect(ids).toHaveLength(2);
		expect(ids).toContain('busy-reason');
		expect(ids?.some((id) => id.endsWith('-hint'))).toBe(true);
	});
});
