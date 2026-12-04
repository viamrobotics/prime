import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { readRootProperty, resolveFontSize } from '../../../../test/computed-style.ts';
import { queryListbox, queryOption } from '../../../../test/locators.ts';
import { Select } from '../select.ts';
import BoundSelect from './fixtures/BoundSelect.svelte';
import ChildlessSelect from './fixtures/ChildlessSelect.svelte';
import HeldBackChildlessSelect from './fixtures/HeldBackChildlessSelect.svelte';
import CustomItemSelect from './fixtures/CustomItemSelect.svelte';
import GroupedSelect from './fixtures/GroupedSelect.svelte';
import HintedSelect from './fixtures/HintedSelect.svelte';
import LabelledHintedSelect from './fixtures/LabelledHintedSelect.svelte';
import LabelledRows from './fixtures/LabelledRows.svelte';
import LabelledSelect from './fixtures/LabelledSelect.svelte';
import OrphanItems from './fixtures/OrphanItems.svelte';

const MIN_ROW_HEIGHT_PX = 24;

const MAX_ROW_HEIGHT_PX = 28;

function queryTrigger() {
	return page.getByRole('combobox', { name: 'Mode' });
}

function readOwner(container: Element) {
	return container.querySelector('[data-testid="owner"]')!.textContent;
}

async function renderOpened() {
	const screen = render(GroupedSelect);
	await queryTrigger().click();
	await expect.element(queryOption('Alpha')).toBeInTheDocument();
	return screen;
}

afterEach(async () => {
	if (queryListbox()) await userEvent.keyboard('{Escape}');
});

describe('Select', () => {
	it.each(['Move', 'Rotate', 'Scale'])('lists the %s item when it opens on click', async (name) => {
		render(BoundSelect);

		await queryTrigger().click();

		await expect.element(queryOption(name)).toBeInTheDocument();
	});

	it('opens with ArrowDown from the focused trigger', async () => {
		render(BoundSelect);
		(queryTrigger().element() as HTMLElement).focus();

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(queryOption('Move')).toBeInTheDocument();
	});

	it('picks the highlighted item with Enter and closes the list', async () => {
		const { container } = render(BoundSelect);
		(queryTrigger().element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(queryOption('Move')).toBeInTheDocument();

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('rotate'));
		await vi.waitFor(() => expect(queryListbox()).toBeNull());
	});

	it('writes the picked item to the bound value and shows its label when closed', async () => {
		const { container } = render(BoundSelect);

		await queryTrigger().click();
		await queryOption('Scale').click();

		await vi.waitFor(() => expect(readOwner(container)).toBe('scale'));
		await expect.element(queryTrigger()).toHaveTextContent('Scale');
	});

	it('does not open when disabled', async () => {
		render(BoundSelect, { props: { disabled: true } });

		await queryTrigger().click({ force: true });

		expect(queryListbox(), 'the list stays closed').toBeNull();
	});

	describe('without children', () => {
		it('names the trigger and shows the placeholder', async () => {
			render(ChildlessSelect);

			await expect.element(queryTrigger()).toBeInTheDocument();
			await expect.element(queryTrigger()).toHaveTextContent('Pick a mode');
		});

		it('lists one option per item, in order', async () => {
			render(ChildlessSelect);

			await queryTrigger().click();
			await expect.element(queryOption('Move')).toBeInTheDocument();

			const names = [...queryListbox()!.querySelectorAll('[role="option"]')].map((node) =>
				node.textContent?.trim()
			);

			expect(names).toEqual(['Move', 'Rotate', 'Scale']);
		});

		it('writes the picked item to the bound value and shows its label when closed', async () => {
			const { container } = render(ChildlessSelect);

			await queryTrigger().click();
			await queryOption('Rotate').click();

			await vi.waitFor(() => expect(readOwner(container)).toBe('rotate'));
			await vi.waitFor(() => expect(queryListbox()).toBeNull());
			await expect.element(queryTrigger()).toHaveTextContent('Rotate');
		});
	});

	describe('density', () => {
		it('renders the trigger between 24px and 28px tall in text-xs', () => {
			render(BoundSelect);

			const element = queryTrigger().element();
			const { height } = element.getBoundingClientRect();

			expect(height).toBeGreaterThanOrEqual(MIN_ROW_HEIGHT_PX);
			expect(height).toBeLessThanOrEqual(MAX_ROW_HEIGHT_PX);
			expect(getComputedStyle(element).fontSize).toBe(
				resolveFontSize(readRootProperty('--text-xs'))
			);
		});

		it('renders an open item between 24px and 28px tall in text-xs', async () => {
			render(BoundSelect);

			await queryTrigger().click();
			const element = queryOption('Rotate').element();
			const { height } = element.getBoundingClientRect();

			expect(height).toBeGreaterThanOrEqual(MIN_ROW_HEIGHT_PX);
			expect(height).toBeLessThanOrEqual(MAX_ROW_HEIGHT_PX);
			expect(getComputedStyle(element).fontSize).toBe(
				resolveFontSize(readRootProperty('--text-xs'))
			);
		});
	});
});

describe('Select hint', () => {
	const HINT = 'How the gizmo moves the part';

	it('names an info button after the label', async () => {
		render(HintedSelect);

		await expect.element(page.getByRole('button', { name: 'About Mode' })).toBeInTheDocument();
	});

	it('describes the control by the hint while the tooltip is closed', async () => {
		render(HintedSelect);

		expect(page.getByRole('tooltip').query()).toBeNull();
		await expect
			.element(page.getByRole('combobox', { name: 'Mode' }))
			.toHaveAccessibleDescription(HINT);
	});

	it('shows the hint in a tooltip when the button takes focus', async () => {
		render(HintedSelect);

		await userEvent.tab();
		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'About Mode' })).toHaveFocus();
		await expect.element(page.getByRole('tooltip')).toHaveTextContent(HINT);
	});

	it('renders no button and no description without a hint', async () => {
		render(ChildlessSelect);

		expect(page.getByRole('button', { name: 'About Mode' }).query()).toBeNull();
		await expect
			.element(page.getByRole('combobox', { name: 'Mode' }))
			.not.toHaveAttribute('aria-describedby');
	});
});

describe('Select label', () => {
	const HINT = 'How the gizmo moves the part';
	const LABEL_GAP_PX = 8;

	it('names the trigger from the visible label', async () => {
		render(LabelledSelect);

		await expect.element(queryTrigger()).toHaveTextContent('Pick a mode');
		await expect.element(page.getByText('Mode', { exact: true })).toHaveClass('control-label');
	});

	it('points the label at the trigger', () => {
		render(LabelledSelect);

		const label = page.getByText('Mode', { exact: true }).element();

		expect(label.getAttribute('for')).toBe(queryTrigger().element().id);
	});

	it('writes the picked item to the bound value', async () => {
		const { container } = render(LabelledSelect);

		await queryTrigger().click();
		await queryOption('Scale').click();

		await vi.waitFor(() => expect(readOwner(container)).toBe('scale'));
	});

	it('does not open when disabled', async () => {
		render(LabelledSelect, { props: { disabled: true } });

		await queryTrigger().click({ force: true });

		expect(queryListbox(), 'the list stays closed').toBeNull();
	});

	it('sits the trigger 8px after the label, centered on the row', () => {
		render(LabelledSelect);

		const label = page.getByText('Mode', { exact: true }).element().getBoundingClientRect();
		const field = queryTrigger().element().getBoundingClientRect();

		expect(field.left - label.right).toBe(LABEL_GAP_PX);
		expect(field.top + field.height / 2).toBeCloseTo(label.top + label.height / 2, 0);
	});

	it('lines the trigger up with a TextField input of the same label', () => {
		render(LabelledRows);

		const input = page.getByRole('textbox', { name: 'Mode' }).element().getBoundingClientRect();
		const field = queryTrigger().element().getBoundingClientRect();

		expect(field.left).toBe(input.left);
		expect(field.width).toBe(input.width);
	});

	it('names an info button after the label and describes the trigger by the hint', async () => {
		render(LabelledHintedSelect);

		await expect.element(page.getByRole('button', { name: 'About Mode' })).toBeInTheDocument();
		expect(page.getByRole('tooltip').query()).toBeNull();
		await expect.element(queryTrigger()).toHaveAccessibleDescription(HINT);
	});

	it('shows the hint in a tooltip when the button takes focus, before the trigger', async () => {
		render(LabelledHintedSelect);

		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'About Mode' })).toHaveFocus();
		await expect.element(page.getByRole('tooltip')).toHaveTextContent(HINT);
	});

	it('draws no label without one', () => {
		render(ChildlessSelect);

		expect(document.querySelector('label.control-label')).toBeNull();
	});
});

describe('Select parts', () => {
	it('sets item padding to 6px across and 2px down', async () => {
		await renderOpened();

		const item = getComputedStyle(queryOption('Alpha').element());

		expect(item.paddingLeft).toBe('6px');
		expect(item.paddingTop).toBe('2px');
	});

	it('sets group heading padding to 6px across and 2px down', async () => {
		await renderOpened();

		const heading = getComputedStyle(page.getByText('Modes', { exact: true }).element());

		expect(heading.paddingLeft).toBe('6px');
		expect(heading.paddingTop).toBe('2px');
	});

	it('puts the class prop on the trigger', () => {
		render(GroupedSelect);

		expect(
			queryTrigger().element().classList.contains('trigger-extra'),
			'trigger carries the class'
		).toBe(true);
	});

	it('puts the class prop on a hand-built item', async () => {
		await renderOpened();

		expect(
			queryOption('Alpha').element().classList.contains('item-extra'),
			'item carries the class'
		).toBe(true);
	});

	it('marks a disabled item aria-disabled', async () => {
		await renderOpened();

		await expect.element(queryOption('Beta')).toHaveAttribute('aria-disabled', 'true');
	});

	it('does not pick a disabled item', async () => {
		const { container } = await renderOpened();

		await queryOption('Beta').click({ force: true });

		expect(readOwner(container)).toBe('');
	});
});

describe('Select.Items', () => {
	it('renders the children snippet for each item with its selected state', async () => {
		render(CustomItemSelect);

		await queryTrigger().click();

		await expect.element(queryOption('Alpha:false')).toBeInTheDocument();
		await expect
			.element(page.getByRole('option', { name: /Beta/ }))
			.toHaveTextContent('Beta:false');
	});

	it('passes disabled through to the item', async () => {
		render(CustomItemSelect);

		await queryTrigger().click();

		await expect
			.element(page.getByRole('option', { name: /Beta/ }))
			.toHaveAttribute('aria-disabled', 'true');
	});

	it('marks the picked item selected in the children snippet', async () => {
		render(CustomItemSelect);
		await queryTrigger().click();
		await queryOption('Alpha:false').click();

		await queryTrigger().click();

		await expect.element(queryOption('Alpha:true')).toBeInTheDocument();
	});

	it('throws outside a Select', () => {
		expect(() => render(OrphanItems)).toThrow('Select.Items must be rendered inside a Select.');
	});
});

describe('Select width', () => {
	const items = [
		{ value: 'move', label: 'Move' },
		{ value: 'rotate', label: 'Rotate' }
	];

	const CONTAINER_WIDTH = '256px';

	it("fills its container's width without children", () => {
		const { container } = render(ChildlessSelect);
		container.style.width = CONTAINER_WIDTH;

		expect(queryTrigger().element().getBoundingClientRect().width).toBe(
			container.getBoundingClientRect().width
		);
	});

	it("fills its container's width with a hint", () => {
		const { container } = render(HintedSelect);
		container.style.width = CONTAINER_WIDTH;

		const row = queryTrigger().element().parentElement!;
		expect(row.getBoundingClientRect().width).toBe(container.getBoundingClientRect().width);
	});

	it('puts class on the trigger', async () => {
		render(Select, { props: { items, 'aria-label': 'Mode', class: 'min-w-0 flex-1' } });

		await expect.element(queryTrigger()).toHaveClass('min-w-0', 'flex-1');
	});
});

describe('Select held back', () => {
	it('a childless Select puts aria-disabled and the joined aria-describedby on the trigger', async () => {
		render(HeldBackChildlessSelect);

		const held = page.getByRole('combobox', { name: 'Mode' });
		await expect.element(held).toHaveAttribute('aria-disabled', 'true');
		const ids = held.element().getAttribute('aria-describedby')?.split(' ');
		expect(ids).toHaveLength(2);
		expect(ids).toContain('busy-reason');
		expect(ids?.some((id) => id.endsWith('-hint'))).toBe(true);
	});
});
