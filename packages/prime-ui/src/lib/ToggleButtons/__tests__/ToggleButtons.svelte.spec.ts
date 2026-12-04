import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import {
	readBackgroundColor,
	readBorderColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryRadioGroup, queryRadios } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import BoundToggleButtons from './fixtures/BoundToggleButtons.svelte';
import ControlledToggleButtons from './fixtures/ControlledToggleButtons.svelte';
import UndefinedToggleButtons from './fixtures/UndefinedToggleButtons.svelte';

const items = [
	{ value: 'sm', label: 'Small' },
	{ value: 'md', label: 'Medium' },
	{ value: 'lg', label: 'Large' }
];

function queryRadio(container: Element, label: string) {
	return queryRadios(container).find((item) => item.textContent?.includes(label))!;
}

describe('ToggleButtons', () => {
	it.each([
		{
			source: 'items',
			props: {
				items: [
					{ value: 'xs', label: 'Tiny' },
					{ value: 'xl', label: 'Huge' }
				]
			},
			labels: ['Tiny', 'Huge']
		},
		{ source: 'Item children', props: {}, labels: ['Small', 'Medium', 'Large'] }
	])('renders one radio per option from $source inside the group', ({ props, labels }) => {
		const { container } = render(BoundToggleButtons, { props });

		expect(
			[...queryRadioGroup(container).querySelectorAll('[role="radio"]')].map((item) =>
				item.textContent?.trim()
			)
		).toEqual(labels);
	});

	it('marks only the bound value checked', () => {
		const { container } = render(BoundToggleButtons, { props: { items } });

		expect(queryRadios(container).map((item) => item.getAttribute('aria-checked'))).toEqual([
			'true',
			'false',
			'false'
		]);
	});

	it('two-way: clicking an item writes its value to the owner and checks it alone', async () => {
		const { container } = render(BoundToggleButtons, { props: { items } });

		await userEvent.click(queryRadio(container, 'Large'));

		expect(readOwner(container)).toBe('lg');
		expect(queryRadios(container).map((item) => item.getAttribute('aria-checked'))).toEqual([
			'false',
			'false',
			'true'
		]);
	});

	it('two-way: starts from undefined without throwing and writes the clicked value', async () => {
		const { container } = render(UndefinedToggleButtons);
		expect(container.querySelector('[aria-checked="true"]')).toBeNull();
		expect(readOwner(container)).toBe('undefined');

		await userEvent.click(queryRadio(container, 'Medium'));

		expect(readOwner(container)).toBe('md');
	});

	it.each([
		{ accept: true, expected: 'lg', checked: 'true' },
		{ accept: false, expected: 'sm', checked: 'false' }
	])(
		'controlled: a setter that accepts is $accept updates the owner to $expected',
		async ({ accept, expected, checked }) => {
			const { container } = render(ControlledToggleButtons, { props: { accept } });

			await userEvent.click(queryRadio(container, 'Large'));

			expect(readOwner(container)).toBe(expected);
			expect(queryRadio(container, 'Large').getAttribute('aria-checked')).toBe(checked);
		}
	);

	it('disables every item when the group is disabled', () => {
		const { container } = render(BoundToggleButtons, { props: { disabled: true } });

		expect(queryRadios(container).map((item) => item.disabled)).toEqual([true, true, true]);
	});

	it('paints every unselected item disabled when the group is disabled', () => {
		const { container } = render(BoundToggleButtons, { props: { disabled: true } });
		const unselected = [queryRadio(container, 'Medium'), queryRadio(container, 'Large')];
		const background = resolveUtilityColor('bg-disabled-light', 'backgroundColor');
		const text = resolveUtilityColor('text-disabled-dark', 'color');

		expect(unselected.map(readBackgroundColor)).toEqual([background, background]);
		expect(unselected.map(readTextColor)).toEqual([text, text]);
	});

	it('paints the selected item of a disabled group disabled and darker than the others', () => {
		const { container } = render(BoundToggleButtons, { props: { disabled: true } });
		const selected = queryRadio(container, 'Small');
		const other = queryRadio(container, 'Medium');

		expect(readBackgroundColor(selected)).toBe(resolveUtilityColor('bg-gray-4', 'backgroundColor'));
		expect(readBackgroundColor(selected)).not.toBe(readBackgroundColor(other));
		expect(readTextColor(selected)).toBe(resolveUtilityColor('text-disabled-dark', 'color'));
	});

	it('disables an item alone when it is disabled itself', () => {
		const { container } = render(BoundToggleButtons, { props: { itemDisabled: true } });

		expect(queryRadios(container).map((item) => item.disabled)).toEqual([false, true, false]);
	});

	it('is invalid in the error state', () => {
		const { container } = render(BoundToggleButtons, { props: { state: 'error' } });

		expect(queryRadioGroup(container).getAttribute('aria-invalid')).toBe('true');
	});

	it('is a radiogroup and not a plain group', () => {
		const { container } = render(BoundToggleButtons);

		expect(container.querySelectorAll('[role="radiogroup"]')).toHaveLength(1);
		expect(container.querySelector('[role="group"]')).toBeNull();
	});

	it.each([
		{ state: 'error', color: 'border-danger-dark' },
		{ state: 'none', color: 'border-gray-6' }
	] as const)('draws every item border $color in the $state state', ({ state, color }) => {
		const { container } = render(BoundToggleButtons, { props: { state } });
		const expected = resolveUtilityColor(color, 'borderTopColor');

		expect(queryRadios(container).map(readBorderColor)).toEqual([expected, expected, expected]);
	});

	it('keeps the disabled border over the error border', () => {
		const { container } = render(BoundToggleButtons, { props: { state: 'error', disabled: true } });

		expect(readBorderColor(queryRadio(container, 'Medium'))).toBe(
			resolveUtilityColor('border-disabled-light', 'borderTopColor')
		);
	});

	it('makes the selected option the only Tab stop', () => {
		const { container } = render(BoundToggleButtons, { props: { initial: 'md' } });

		expect(queryRadios(container).map((item) => item.tabIndex)).toEqual([-1, 0, -1]);
	});

	it('Tab from before the group focuses the selected option', async () => {
		const { container } = render(BoundToggleButtons, { props: { initial: 'lg' } });

		await userEvent.tab();

		expect(document.activeElement).toBe(queryRadio(container, 'Large'));
	});

	it('keeps a Tab stop when the selected option is disabled', async () => {
		const { container } = render(BoundToggleButtons, {
			props: { initial: 'md', itemDisabled: true }
		});

		await userEvent.tab();

		expect(queryRadio(container, 'Medium').disabled).toBe(true);
		expect(document.activeElement).toBe(queryRadio(container, 'Small'));
	});

	it('moves the Tab stop to an option when it is clicked', async () => {
		const { container } = render(BoundToggleButtons, { props: { initial: 'md' } });

		await userEvent.click(queryRadio(container, 'Large'));

		expect(queryRadios(container).map((item) => item.tabIndex)).toEqual([-1, -1, 0]);
	});

	it.each([
		{ case: 'the value is unset', render: () => render(UndefinedToggleButtons) },
		{
			case: 'the value matches no option',
			render: () => render(BoundToggleButtons, { props: { initial: 'xl' } })
		}
	])('leaves the Tab stop on the first option when $case', async ({ render: renderGroup }) => {
		const { container } = renderGroup();

		expect(queryRadios(container).map((item) => item.tabIndex)).toEqual([0, -1, -1]);

		await userEvent.tab();

		expect(document.activeElement).toBe(queryRadio(container, 'Small'));
	});

	it('leaves the Tab stop on the first enabled option when the value matches no option', async () => {
		const { container } = render(BoundToggleButtons, {
			props: { initial: 'xl', items: [{ value: 'off', label: 'Off', disabled: true }, ...items] }
		});

		await userEvent.tab();

		expect(document.activeElement).toBe(queryRadio(container, 'Small'));
	});

	describe('aria-disabled on an item', () => {
		it('keeps the item focusable and reachable by arrow keys', async () => {
			const { container } = render(BoundToggleButtons, { props: { itemAriaDisabled: true } });
			queryRadio(container, 'Small').focus();

			await userEvent.keyboard('{ArrowRight}');

			expect(queryRadio(container, 'Medium').disabled).toBe(false);
			expect(document.activeElement).toBe(queryRadio(container, 'Medium'));
		});

		it('does not select the item on click', async () => {
			const { container } = render(BoundToggleButtons, { props: { itemAriaDisabled: true } });

			// Playwright refuses to click an aria-disabled element, so dispatch the click directly.
			queryRadio(container, 'Medium').click();

			expect(readOwner(container)).toBe('sm');
			expect(queryRadio(container, 'Medium').getAttribute('aria-checked')).toBe('false');
		});

		it.each(['{Enter}', ' '])('does not select the item on the %j key', async (key) => {
			const { container } = render(BoundToggleButtons, { props: { itemAriaDisabled: true } });
			queryRadio(container, 'Medium').focus();

			await userEvent.keyboard(key);

			expect(readOwner(container)).toBe('sm');
		});

		it('still selects the other options', async () => {
			const { container } = render(BoundToggleButtons, { props: { itemAriaDisabled: true } });

			await userEvent.click(queryRadio(container, 'Large'));

			expect(readOwner(container)).toBe('lg');
		});

		it('paints the item disabled, also under the pointer', async () => {
			const { container } = render(BoundToggleButtons, { props: { itemAriaDisabled: true } });
			const item = queryRadio(container, 'Medium');
			const background = resolveUtilityColor('bg-disabled-light', 'backgroundColor');
			const text = resolveUtilityColor('text-disabled-dark', 'color');

			expect(readBackgroundColor(item)).toBe(background);
			expect(readTextColor(item)).toBe(text);
			expect(readBorderColor(item)).toBe(
				resolveUtilityColor('border-disabled-light', 'borderTopColor')
			);

			expect(getComputedStyle(item).cursor).toBe('not-allowed');

			await userEvent.hover(item);

			expect(readBackgroundColor(item)).toBe(background);
		});

		it('paints the selected item disabled and darker than the others', () => {
			const { container } = render(BoundToggleButtons, {
				props: { initial: 'md', itemAriaDisabled: true }
			});

			const selected = queryRadio(container, 'Medium');

			expect(readBackgroundColor(selected)).toBe(
				resolveUtilityColor('bg-gray-4', 'backgroundColor')
			);

			expect(readTextColor(selected)).toBe(resolveUtilityColor('text-disabled-dark', 'color'));
		});

		it('keeps the disabled border over the error border', () => {
			const { container } = render(BoundToggleButtons, {
				props: { state: 'error', itemAriaDisabled: true }
			});

			expect(readBorderColor(queryRadio(container, 'Medium'))).toBe(
				resolveUtilityColor('border-disabled-light', 'borderTopColor')
			);
		});

		it('keeps the Tab stop on the selected option when it is aria-disabled', async () => {
			const { container } = render(BoundToggleButtons, {
				props: { initial: 'md', itemAriaDisabled: true }
			});

			await userEvent.tab();

			expect(document.activeElement).toBe(queryRadio(container, 'Medium'));
		});
	});

	it('passes aria-labelledby and aria-describedby to the group', () => {
		const { container } = render(BoundToggleButtons, {
			props: { 'aria-labelledby': 'label-id', 'aria-describedby': 'hint-id' }
		});

		expect(queryRadioGroup(container).getAttribute('aria-labelledby')).toBe('label-id');
		expect(queryRadioGroup(container).getAttribute('aria-describedby')).toBe('hint-id');
	});

	it('paints the selected item light and default, and the others medium and subtle', () => {
		const { container } = render(BoundToggleButtons);
		const selected = resolveUtilityColor('bg-light', 'backgroundColor');
		const unselected = resolveUtilityColor('bg-medium', 'backgroundColor');
		const selectedText = resolveUtilityColor('text-default', 'color');
		const unselectedText = resolveUtilityColor('text-subtle-1', 'color');

		expect(queryRadios(container).map(readBackgroundColor)).toEqual([
			selected,
			unselected,
			unselected
		]);

		expect(queryRadios(container).map(readTextColor)).toEqual([
			selectedText,
			unselectedText,
			unselectedText
		]);
	});

	it('ArrowRight moves focus to the next item without changing the selection', async () => {
		const { container } = render(BoundToggleButtons);
		queryRadio(container, 'Small').focus();

		await userEvent.keyboard('{ArrowRight}');

		expect(document.activeElement).toBe(queryRadio(container, 'Medium'));
		expect(readOwner(container)).toBe('sm');
	});

	it('clicking the selected item keeps it selected', async () => {
		const { container } = render(BoundToggleButtons);

		await userEvent.click(queryRadio(container, 'Small'));

		expect(queryRadio(container, 'Small').getAttribute('aria-checked')).toBe('true');
		expect(readOwner(container)).toBe('sm');
	});

	it('ArrowRight wraps from the last item to the first', async () => {
		const { container } = render(BoundToggleButtons);
		queryRadio(container, 'Large').focus();

		await userEvent.keyboard('{ArrowRight}');

		expect(document.activeElement).toBe(queryRadio(container, 'Small'));
	});
});
