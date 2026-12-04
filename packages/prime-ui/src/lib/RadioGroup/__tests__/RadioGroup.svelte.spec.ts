import { mdiRadioboxBlank, mdiRadioboxMarked } from '@mdi/js';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { queryRadioGroup, queryRadios } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import BoundRadioGroup from './fixtures/BoundRadioGroup.svelte';
import ControlledRadioGroup from './fixtures/ControlledRadioGroup.svelte';
import DescribedRadioGroup from './fixtures/DescribedRadioGroup.svelte';
import IndicatorRadioGroup from './fixtures/IndicatorRadioGroup.svelte';
import UndefinedRadioGroup from './fixtures/UndefinedRadioGroup.svelte';

function queryRadio(container: Element, label: string) {
	return queryRadios(container).find((item) => item.textContent?.includes(label))!;
}

function readIconPaths(container: Element) {
	return [...container.querySelectorAll('svg path')].map((path) => path.getAttribute('d'));
}

function readIconColors(container: Element) {
	return [...container.querySelectorAll('[role="radio"] svg')].map(readTextColor);
}

describe('RadioGroup', () => {
	it('renders one radio per item with only the bound value marked', () => {
		const { container } = render(BoundRadioGroup);

		expect(queryRadios(container).map((item) => item.getAttribute('aria-checked'))).toEqual([
			'true',
			'false',
			'false'
		]);

		expect(readIconPaths(container)).toEqual([
			mdiRadioboxMarked,
			mdiRadioboxBlank,
			mdiRadioboxBlank
		]);
	});

	it('wears the shared focus ring on each item', () => {
		const { container } = render(BoundRadioGroup);

		expect(queryRadios(container).map((item) => item.classList.contains('focus-ring'))).toEqual([
			true,
			true,
			true
		]);
	});

	it('paints the checked icon default and each unchecked icon subtle', () => {
		const { container } = render(BoundRadioGroup);
		const checked = resolveUtilityColor('text-default', 'color');
		const unchecked = resolveUtilityColor('text-subtle-2', 'color');

		expect(readIconColors(container)).toEqual([checked, unchecked, unchecked]);
	});

	it('renders a passed indicator with the checked state instead of the radio icon', () => {
		const { container } = render(IndicatorRadioGroup);

		expect(container.querySelector('[data-testid="indicator"]')?.textContent).toBe('on');
		expect(readIconPaths(container)).toEqual([mdiRadioboxBlank]);
	});

	it.each([
		{ orientation: undefined, direction: 'column', attribute: 'vertical' },
		{ orientation: 'horizontal', direction: 'row', attribute: 'horizontal' }
	] as const)(
		'lays items out in a $direction for orientation $orientation',
		({ orientation, direction, attribute }) => {
			const { container } = render(BoundRadioGroup, { props: { orientation } });

			expect(queryRadioGroup(container).dataset.orientation).toBe(attribute);
			expect(getComputedStyle(queryRadioGroup(container)).flexDirection).toBe(direction);
		}
	);

	it('marks every item disabled when the group is disabled', () => {
		const { container } = render(BoundRadioGroup, { props: { disabled: true } });

		expect(queryRadios(container).map((item) => item.disabled)).toEqual([true, true, true]);
		expect(queryRadios(container).map((item) => item.dataset.disabled)).toEqual(['', '', '']);
	});

	it('paints every label and icon disabled when the group is disabled', () => {
		const { container } = render(BoundRadioGroup, { props: { disabled: true } });
		const disabled = resolveUtilityColor('text-disabled-dark', 'color');

		expect(queryRadios(container).map(readTextColor)).toEqual([disabled, disabled, disabled]);
		expect(readIconColors(container)).toEqual([disabled, disabled, disabled]);
	});

	it('is invalid and colors every icon danger in the error state', () => {
		const { container } = render(BoundRadioGroup, { props: { state: 'error' } });
		const danger = resolveUtilityColor('text-danger-dark', 'color');

		expect(queryRadioGroup(container).getAttribute('aria-invalid')).toBe('true');
		expect(readIconColors(container)).toEqual([danger, danger, danger]);
	});

	it('renders a hidden form input carrying the value when given a name', () => {
		const { container } = render(BoundRadioGroup, { props: { name: 'size' } });

		expect(container.querySelector<HTMLInputElement>('input[name="size"]')?.value).toBe('sm');
	});

	it('two-way: clicking an item writes its value to the owner', async () => {
		const { container } = render(BoundRadioGroup);

		await userEvent.click(queryRadio(container, 'Large'));

		expect(readOwner(container)).toBe('lg');
	});

	it('two-way: ArrowDown moves focus to the next item and selects it', async () => {
		const { container } = render(BoundRadioGroup);
		await userEvent.click(queryRadio(container, 'Small'));

		await userEvent.keyboard('{ArrowDown}');

		expect(document.activeElement).toBe(queryRadio(container, 'Medium'));
		expect(readOwner(container)).toBe('md');
	});

	it('two-way: renders nothing checked from undefined state and writes the clicked value', async () => {
		const { container } = render(UndefinedRadioGroup);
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
			const { container } = render(ControlledRadioGroup, { props: { accept } });

			await userEvent.click(queryRadio(container, 'Large'));

			expect(readOwner(container)).toBe(expected);
			expect(queryRadio(container, 'Large').getAttribute('aria-checked')).toBe(checked);
		}
	);

	describe('description and details', () => {
		it('describes the radio with the description text', async () => {
			const { container } = render(DescribedRadioGroup);

			await expect
				.element(queryRadio(container, 'Email'))
				.toHaveAccessibleDescription('We send a code.');

			expect(queryRadio(container, 'Email').textContent).not.toContain('We send');
		});

		it('shows the details only while the item is checked', async () => {
			const { container } = render(DescribedRadioGroup);
			function field() {
				return container.querySelector('input[aria-label="Email address"]');
			}

			expect(field()).toBeNull();
			await userEvent.click(queryRadio(container, 'Email'));
			expect(field()).not.toBeNull();
			await userEvent.click(queryRadio(container, 'Text message'));
			expect(field()).toBeNull();
		});

		it('puts class on the wrapper when a description is given, and on the button otherwise', () => {
			const { container } = render(DescribedRadioGroup);

			const wrapper = container.querySelector('.wrapper-class')!;

			expect(wrapper.tagName).toBe('DIV');
			expect(wrapper.contains(queryRadio(container, 'Email')), 'wrapper holds the radio').toBe(
				true
			);

			expect(
				queryRadio(container, 'Email').classList.contains('wrapper-class'),
				'class left off the described radio'
			).toBe(false);

			expect(
				queryRadio(container, 'None').classList.contains('plain-class'),
				'class on the plain radio'
			).toBe(true);
		});
	});
});
