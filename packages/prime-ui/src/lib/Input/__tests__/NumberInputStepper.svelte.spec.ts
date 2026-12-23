import type { ComponentProps } from 'svelte';

import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { queryInput } from '../../../../test/locators.ts';
import { addOutsideInput } from '../../../../test/outside-input.ts';
import NumberInput from '../NumberInput.svelte';
import ControlledNumberInput from './fixtures/ControlledNumberInput.svelte';
import FieldsetNumberInput from './fixtures/FieldsetNumberInput.svelte';
import GroupedNumberInput from './fixtures/GroupedNumberInput.svelte';
import TallTrailingNumberInput from './fixtures/TallTrailingNumberInput.svelte';

type Direction = 'up' | 'down';

const STEPPER_WIDTH_PX = 8;

const GROUP_GAP_PX = 4;

function queryStepper(container: Element) {
	return container.querySelector<HTMLElement>('[data-number-stepper]')!;
}

function queryStepButton(container: Element, direction: Direction) {
	return container.querySelector<HTMLButtonElement>(
		`[data-number-stepper] [data-step="${direction}"]`
	)!;
}

function hold(button: HTMLButtonElement) {
	button.dispatchEvent(
		new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 })
	);
}

function press(button: HTMLButtonElement) {
	hold(button);
	window.dispatchEvent(new PointerEvent('pointerup'));
}

function renderRecorded(props: Omit<ComponentProps<typeof NumberInput>, 'aria-label'> = {}) {
	const inputs: string[] = [];
	const changes: string[] = [];
	const screen = render(NumberInput, {
		props: {
			'aria-label': 'Quantity',
			...props,
			oninput: (event) => inputs.push(event.currentTarget.value),
			onchange: (event) => changes.push(event.currentTarget.value)
		}
	});

	return { ...screen, inputs, changes };
}

function useFakeTimers() {
	vi.useFakeTimers();
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

function measureStepperInset(container: Element) {
	const frame = queryStepper(container).parentElement!;
	const border = Number.parseFloat(getComputedStyle(frame).borderTopWidth);
	const outer = frame.getBoundingClientRect();
	const box = queryStepper(container).getBoundingClientRect();
	return {
		right: outer.right - border - box.right,
		top: box.top - outer.top - border,
		bottom: outer.bottom - border - box.bottom
	};
}

/** Parks the pointer on an element away from the frame, so the frame is at rest. */
async function leaveFrame() {
	const outside = addOutsideInput();
	onTestFinished(() => outside.remove());
	await userEvent.hover(outside);
}

/** How far the suffix ends from the frame's padding edge, and the width the spacer takes. */
function measureColumn(container: Element) {
	const frame = queryStepper(container).parentElement!;
	const style = getComputedStyle(frame);
	const edge =
		frame.getBoundingClientRect().right -
		Number.parseFloat(style.borderRightWidth) -
		Number.parseFloat(style.paddingRight);
	const suffix = container.querySelector('[data-testid="suffix"]')!;
	const spacer = queryStepper(container).previousElementSibling!;
	return {
		suffixGap: edge - suffix.getBoundingClientRect().right,
		spacerWidth: spacer.getBoundingClientRect().width
	};
}

function renderSuffixed() {
	return render(GroupedNumberInput, { props: { groupClass: 'w-48' } });
}

describe('NumberInput.Stepper', () => {
	it('takes no width at rest, so the suffix ends at the frame padding', async () => {
		await leaveFrame();
		const { container } = renderSuffixed();

		expect(measureColumn(container)).toEqual({ suffixGap: 0, spacerWidth: 0 });
	});

	it('takes its 8px while the frame is hovered', async () => {
		const { container } = renderSuffixed();

		await userEvent.hover(queryInput(container));

		expect(measureColumn(container)).toEqual({
			suffixGap: STEPPER_WIDTH_PX + GROUP_GAP_PX,
			spacerWidth: STEPPER_WIDTH_PX
		});
	});

	it('takes its 8px while the frame holds focus', async () => {
		await leaveFrame();
		const { container } = renderSuffixed();

		queryInput(container).focus();

		expect(measureColumn(container)).toEqual({
			suffixGap: STEPPER_WIDTH_PX + GROUP_GAP_PX,
			spacerWidth: STEPPER_WIDTH_PX
		});
	});

	it.each(['disabled', 'readonly'])('takes no width on a hovered %s input', async (lock) => {
		const { container } = renderSuffixed();
		queryInput(container).setAttribute(lock, '');

		await userEvent.hover(queryStepper(container).parentElement!);

		expect(measureColumn(container)).toEqual({ suffixGap: 0, spacerWidth: 0 });
	});

	it.each([
		{ direction: 'up', expected: '5.5' },
		{ direction: 'down', expected: '4.5' }
	] as const)('steps $direction by one step', ({ direction, expected }) => {
		const { container } = renderRecorded({ value: 5, step: 0.5 });

		press(queryStepButton(container, direction));

		expect(queryInput(container).value).toBe(expected);
	});

	it('fires input and then change on each step, as a native spin button does', () => {
		const { container, inputs, changes } = renderRecorded({ value: 2 });

		press(queryStepButton(container, 'up'));
		press(queryStepButton(container, 'up'));

		expect(inputs).toEqual(['3', '4']);
		expect(changes).toEqual(['3', '4']);
	});

	it.each([
		{ direction: 'up', value: 9, bounds: { max: 10 }, expected: '10' },
		{ direction: 'down', value: 1, bounds: { min: 0 }, expected: '0' }
	] as const)(
		'stops $direction at the bound and fires nothing past it',
		({ direction, value, bounds, expected }) => {
			const { container, inputs } = renderRecorded({ value, ...bounds });

			press(queryStepButton(container, direction));
			press(queryStepButton(container, direction));

			expect(queryInput(container).value).toBe(expected);
			expect(inputs).toEqual([expected]);
		}
	);

	it('steps by 1 under step="any"', () => {
		const { container } = renderRecorded({ value: 2, step: 'any' });

		press(queryStepButton(container, 'up'));

		expect(queryInput(container).value).toBe('3');
		expect(queryInput(container).getAttribute('step')).toBe('any');
	});

	it('writes the stepped number to a bound value', async () => {
		const { container } = render(GroupedNumberInput, { props: { value: 4 } });

		press(queryStepButton(container, 'up'));

		await vi.waitFor(() => expect(queryInput(container).value).toBe('5'));
	});

	it.each([
		{ mode: 'accepts', accept: true, shown: '1' },
		{ mode: 'vetoes', accept: false, shown: '' }
	])('a function-binding setter $mode a step', async ({ accept, shown }) => {
		const { container } = render(ControlledNumberInput, { props: { accept } });

		press(queryStepButton(container, 'up'));

		await vi.waitFor(() => expect(queryInput(container).value).toBe(shown));
		expect(container.querySelector('[data-testid="owner"]')?.textContent).toBe(shown);
	});

	it('repeats every 60 ms once a press is held past 400 ms', () => {
		useFakeTimers();
		const { container, inputs } = renderRecorded({ value: 5 });

		hold(queryStepButton(container, 'up'));
		vi.advanceTimersByTime(399);
		expect(inputs, 'one step before the delay').toEqual(['6']);

		vi.advanceTimersByTime(121);
		expect(inputs, 'repeats at 460 and 520 ms').toEqual(['6', '7', '8']);
	});

	it.each([
		{ end: 'pointerup', event: () => new PointerEvent('pointerup') },
		{ end: 'pointercancel', event: () => new PointerEvent('pointercancel') },
		{ end: 'window blur', event: () => new FocusEvent('blur') }
	])('stops repeating on $end', ({ event }) => {
		useFakeTimers();
		const { container, inputs } = renderRecorded({ value: 5 });
		hold(queryStepButton(container, 'up'));
		vi.advanceTimersByTime(460);

		window.dispatchEvent(event());
		vi.advanceTimersByTime(1000);

		expect(inputs).toEqual(['6', '7']);
	});

	it.each([
		{ lock: 'disabled', props: { disabled: true } },
		{ lock: 'readonly', props: { readonly: true } }
	])('hides and ignores a press while the input is $lock', ({ props }) => {
		const { container, inputs } = renderRecorded({ value: 5, ...props });

		press(queryStepButton(container, 'up'));

		expect(getComputedStyle(queryStepper(container)).visibility).toBe('hidden');
		expect(queryInput(container).value).toBe('5');
		expect(inputs).toEqual([]);
	});

	it('hides and ignores a press inside a disabled fieldset', () => {
		const { container } = render(FieldsetNumberInput);

		press(queryStepButton(container, 'up'));

		expect(getComputedStyle(queryStepper(container)).visibility).toBe('hidden');
		expect(queryInput(container).value).toBe('3');
	});

	it('is hidden from assistive technology and takes no tab stop', async () => {
		const { container } = renderRecorded({ value: 5 });

		expect(queryStepper(container).closest('[aria-hidden="true"]')).toBe(queryStepper(container));
		expect(
			[...queryStepper(container).querySelectorAll('button')].map((button) => button.tabIndex)
		).toEqual([-1, -1]);

		queryInput(container).focus();
		await userEvent.tab();
		expect(document.activeElement?.closest('[data-number-stepper]')).toBeNull();
	});

	it('keeps focus on the input after a press', async () => {
		const { container } = renderRecorded({ value: 5 });
		queryInput(container).focus();

		await userEvent.click(queryStepButton(container, 'up'));

		expect(queryInput(container).value).toBe('6');
		expect(document.activeElement).toBe(queryInput(container));
	});

	it('shows while the frame is hovered and hides at rest', async () => {
		await leaveFrame();
		const { container } = renderRecorded({ value: 5 });

		expect(getComputedStyle(queryStepper(container)).opacity).toBe('0');

		await userEvent.hover(queryInput(container));
		expect(getComputedStyle(queryStepper(container)).opacity).toBe('1');
	});

	it('renders one stepper on its own and hides the native spin buttons', () => {
		const { container } = renderRecorded({ value: 5 });

		expect(container.querySelectorAll('[data-number-stepper]')).toHaveLength(1);
		expect(getComputedStyle(queryInput(container)).appearance).toBe('textfield');
	});

	it('renders the stepper last in an Input.Group that places none, after the suffix, hiding the native spin buttons', () => {
		const { container } = render(GroupedNumberInput, { props: { hasStepper: false } });
		const group = container.querySelector('[data-testid="group"]')!;

		press(queryStepButton(container, 'up'));

		expect(container.querySelectorAll('[data-number-stepper]')).toHaveLength(1);
		expect(group.lastElementChild).toHaveAttribute('data-number-stepper');
		expect(getComputedStyle(queryInput(container)).appearance).toBe('textfield');
		expect(queryInput(container).value).toBe('2');
	});

	it('renders one stepper when the group places it', () => {
		const { container } = render(GroupedNumberInput);

		expect(container.querySelectorAll('[data-number-stepper]')).toHaveLength(1);
	});

	it('steps the grouped input from a stepper placed after a suffix, right of the suffix', async () => {
		const { container } = render(GroupedNumberInput);
		const suffix = container.querySelector('[data-testid="suffix"]')!;
		await userEvent.hover(queryInput(container));

		press(queryStepButton(container, 'up'));

		expect(container.querySelectorAll('[data-number-stepper]')).toHaveLength(1);
		expect(queryInput(container).value).toBe('2');
		expect(queryStepper(container).getBoundingClientRect().left).toBeGreaterThanOrEqual(
			suffix.getBoundingClientRect().right
		);
	});

	it.each([
		{ frame: 'standalone', renderFrame: () => renderRecorded({ value: 5 }) },
		{
			frame: 'compact group',
			renderFrame: () => render(GroupedNumberInput, { props: { groupClass: 'input-compact' } })
		},
		{ frame: 'taller compact group', renderFrame: () => render(TallTrailingNumberInput) }
	])('fills the $frame frame flush right at full height', ({ renderFrame }) => {
		const { container } = renderFrame();

		expect(measureStepperInset(container)).toEqual({ right: 0, top: 0, bottom: 0 });
	});
});
