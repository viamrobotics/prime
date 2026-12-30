import type { ComponentProps } from 'svelte';

import { mdiBackupRestore } from '@mdi/js';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { resolveTextColor } from '../../../../test/computed-style.ts';
import { queryInput } from '../../../../test/locators.ts';
import { parkPointer } from '../../../../test/park-pointer.ts';
import { readOwner } from '../../../../test/readouts.ts';
import NumberField from '../NumberField.svelte';
import BoundNumberField from './fixtures/BoundNumberField.svelte';
import ControlledNumberField from './fixtures/ControlledNumberField.svelte';
import FieldsetNumberField from './fixtures/FieldsetNumberField.svelte';
import FilteredNumberField from './fixtures/FilteredNumberField.svelte';

const PRESS_X = 5;

const MIDDLE = '50%';

type ControlledOptions = Pick<
	ComponentProps<typeof NumberField>,
	'max' | 'step' | 'disabled' | 'readonly' | 'onkeydown' | 'clearable'
> & { initial?: number; shouldAccept?: boolean };

interface ActionOptions {
	labelPlacement?: 'outside' | 'inset';
	hint?: string;
	disabled?: boolean;
	isActionDisabled?: boolean;
	text?: string;
	longestText?: string;
}

function queryFrame(container: Element) {
	return queryInput(container).parentElement!;
}

async function scrub(offsets: number[], modifier?: 'Alt' | 'Shift') {
	await commands.mouseMove('label', { x: PRESS_X, y: MIDDLE });
	if (modifier) await commands.keyDown(modifier);
	await commands.mouseDown();
	for (const offset of offsets) {
		await commands.mouseMove('label', { x: PRESS_X + offset, y: MIDDLE });
	}

	await commands.mouseUp();
	if (modifier) await commands.keyUp(modifier);
}

function renderControlled(props: ControlledOptions = {}) {
	const record = vi.fn<(next: number | undefined) => void>();
	const screen = render(ControlledNumberField, {
		props: { label: 'Speed', shouldAccept: true, record, ...props }
	});

	return { ...screen, values: () => record.mock.calls.map(([next]) => next) };
}

function queryStepButton(container: Element, direction: 'up' | 'down') {
	return container.querySelector<HTMLButtonElement>(`[data-step="${direction}"]`)!;
}

function hold(button: HTMLButtonElement) {
	button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
}

function press(button: HTMLButtonElement) {
	hold(button);
	window.dispatchEvent(new PointerEvent('pointerup'));
}

function measureStepperInset(container: Element) {
	const group = queryFrame(container);
	const border = Number.parseFloat(getComputedStyle(group).borderTopWidth);
	const outer = group.getBoundingClientRect();
	const box = container.querySelector('[data-number-stepper]')!.getBoundingClientRect();
	return {
		right: outer.right - border - box.right,
		top: box.top - outer.top - border,
		bottom: outer.bottom - border - box.bottom
	};
}

function renderInDisabledFieldset() {
	const record = vi.fn<(next: number | undefined) => void>();
	const screen = render(FieldsetNumberField, {
		props: { label: 'Speed', initial: 5, shouldAccept: true, record }
	});

	return { ...screen, values: () => record.mock.calls.map(([next]) => next) };
}

function useFakeTimers() {
	vi.useFakeTimers();
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

function clampToTwo(next: number) {
	return Math.max(2, next);
}

function rejectZero(next: number) {
	return next === 0 ? undefined : next;
}

function renderFiltered(filter: (next: number) => number | undefined, initial = 25) {
	const record = vi.fn<(next: number | undefined) => void>();
	const screen = render(FilteredNumberField, {
		props: { label: 'Speed', initial, filter, record }
	});

	return { ...screen, values: () => record.mock.calls.map(([next]) => next) };
}

function renderAction({
	labelPlacement,
	hint,
	disabled,
	isActionDisabled,
	text,
	longestText
}: ActionOptions = {}) {
	const onclick = vi.fn<(event: MouseEvent) => void>();
	const { container } = render(NumberField, {
		props: {
			label: 'X',
			labelPlacement,
			hint,
			disabled,
			value: 1,
			action: {
				icon: mdiBackupRestore,
				label: 'Reset',
				onclick,
				disabled: isActionDisabled,
				text,
				longestText
			}
		}
	});

	return { container, reset: page.getByRole('button', { name: 'Reset' }), onclick };
}

describe('NumberField', () => {
	it('takes its accessible name from label', async () => {
		render(NumberField, { props: { label: 'Speed', value: 1 } });

		await expect.element(page.getByRole('spinbutton', { name: 'Speed' })).toBeInTheDocument();
	});

	it.each<{ labelPlacement: 'outside' | 'inset' }>([
		{ labelPlacement: 'outside' },
		{ labelPlacement: 'inset' }
	])('draws an $labelPlacement label at 12 px in the subtle-1 text color', ({ labelPlacement }) => {
		const { container } = render(NumberField, {
			props: { label: 'Speed', labelPlacement, value: 1 }
		});

		const style = getComputedStyle(container.querySelector('label')!);

		expect(style.fontSize).toBe('12px');
		expect(style.color).toBe(resolveTextColor('text-subtle-1'));
	});

	it('takes its accessible name from aria-label without a label', async () => {
		const { container } = render(NumberField, { props: { 'aria-label': 'Speed', value: 1 } });

		await expect.element(page.getByRole('spinbutton', { name: 'Speed' })).toBeInTheDocument();
		expect(container.querySelector('label')).toBeNull();
	});

	it('places the label outside the input box by default', () => {
		const { container } = render(NumberField, { props: { label: 'Speed' } });

		const labelRight = container.querySelector('label')!.getBoundingClientRect().right;
		const boxLeft = queryFrame(container).getBoundingClientRect().left;

		expect(labelRight).toBeLessThanOrEqual(boxLeft);
	});

	it('keeps the input-compact class on the group that wears the frame', () => {
		const { container } = render(NumberField, { props: { label: 'Speed' } });

		expect(queryFrame(container)).toHaveClass('input-compact');
	});

	it.each([
		{ key: '{ArrowUp}', keys: 'ArrowUp', expected: 6 },
		{ key: '{ArrowDown}', keys: 'ArrowDown', expected: 4 },
		{ key: '{Shift>}{ArrowUp}{/Shift}', keys: 'Shift+ArrowUp', expected: 15 },
		{ key: '{Shift>}{ArrowDown}{/Shift}', keys: 'Shift+ArrowDown', expected: -5 },
		{ key: '{Alt>}{ArrowUp}{/Alt}', keys: 'Alt+ArrowUp', expected: 5.1 },
		{ key: '{Alt>}{ArrowDown}{/Alt}', keys: 'Alt+ArrowDown', expected: 4.9 }
	])('$keys from 5 with step 1 writes $expected', async ({ key, expected }) => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', initial: 5 } });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard(key);

		expect(readOwner(container)).toBe(String(expected));
		expect(queryInput(container).value).toBe(String(expected));
	});

	it.each([
		{ key: '{ArrowUp}', keys: 'ArrowUp', expected: 8 },
		{ key: '{ArrowDown}', keys: 'ArrowDown', expected: 7 },
		{ key: '{Shift>}{ArrowUp}{/Shift}', keys: 'Shift+ArrowUp', expected: 17 },
		{ key: '{Shift>}{ArrowDown}{/Shift}', keys: 'Shift+ArrowDown', expected: -2 },
		{ key: '{Alt>}{ArrowUp}{/Alt}', keys: 'Alt+ArrowUp', expected: 7.6 },
		{ key: '{Alt>}{ArrowDown}{/Alt}', keys: 'Alt+ArrowDown', expected: 7.4 }
	])('$keys from 7.5 with step 1 writes $expected', async ({ key, expected }) => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', initial: 7.5 } });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard(key);

		expect(readOwner(container)).toBe(String(expected));
	});

	it('snaps an off-grid value to the next step from min, as the stepper does', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', initial: 4, min: 3, step: 2 }
		});

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}');

		expect(readOwner(container)).toBe('5');
	});

	it.each<{ direction: 'up' | 'down'; key: string }>([
		{ direction: 'up', key: '{ArrowUp}' },
		{ direction: 'down', key: '{ArrowDown}' }
	])(
		'lands an arrow key where the $direction button lands from 7.5',
		async ({ direction, key }) => {
			const stepped = renderControlled({ initial: 7.5 });
			press(queryStepButton(stepped.container, direction));
			const [fromButton] = stepped.values();
			stepped.unmount();

			const { container, values } = renderControlled({ initial: 7.5 });
			await userEvent.click(queryInput(container));
			await userEvent.keyboard(key);

			expect(values()).toEqual([fromButton]);
		}
	);

	it('rounds to the step, so 0.2 plus 0.1 is exactly 0.3', async () => {
		const { container, values } = renderControlled({ initial: 0.2, step: 0.1 });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}');

		expect(values()).toEqual([0.3]);
		expect(readOwner(container)).toBe('0.3');
	});

	it('clamps a key press at max', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', initial: 8, max: 10 }
		});

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');

		expect(readOwner(container)).toBe('10');
	});

	it('clamps a key press at min', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', initial: 2, min: 0 }
		});

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');

		expect(readOwner(container)).toBe('0');
	});

	it('steps an empty field from min', async () => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', min: 3 } });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}');

		expect(readOwner(container)).toBe('4');
	});

	it('skips its own step when a consumer onkeydown prevents default', async () => {
		const { container, values } = renderControlled({
			initial: 5,
			onkeydown: (event) => event.preventDefault()
		});

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}');

		expect(values()).toEqual([]);
		expect(queryInput(container).value).toBe('5');
	});

	it('leaves typing native and unclamped', async () => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', max: 10 } });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('42');

		expect(readOwner(container)).toBe('42');
	});

	it('writes once per move after the threshold, each value larger, ending at start plus px times step', async () => {
		const { container, values } = renderControlled({ initial: 2, step: 0.5 });

		await scrub([10, 20, 30, 40]);

		expect(values(), 'four 10px moves at 0.5 per px from 2').toEqual([7, 12, 17, 22]);
		expect(readOwner(container)).toBe('22');
	});

	it('moves an Alt scrub by a tenth of the step per px', async () => {
		const { container, values } = renderControlled({ initial: 0 });

		await scrub([10, 20, 30], 'Alt');

		expect(values().at(-1)).toBe(3);
		expect(readOwner(container)).toBe('3');
	});

	it('moves a Shift scrub by ten steps per px', async () => {
		const { values } = renderControlled({ initial: 0 });

		await scrub([10], 'Shift');

		expect(values()).toEqual([100]);
	});

	it('clamps a scrub at max', async () => {
		const { container, values } = renderControlled({ initial: 0, max: 5 });

		await scrub([10, 20, 30]);

		expect(values()).toEqual([5]);
		expect(readOwner(container)).toBe('5');
	});

	it('writes nothing for a press under the threshold, and focuses the input', async () => {
		const { container, values } = renderControlled({ initial: 1 });

		await scrub([3]);

		expect(values()).toEqual([]);
		expect(document.activeElement).toBe(queryInput(container));
	});

	it('starts writing on a 5 px move, the first whole pixel past the 4 px threshold', async () => {
		const { values } = renderControlled({ initial: 1 });

		await scrub([5]);

		expect(values()).toEqual([6]);
	});

	it('keeps focus off the input after a scrub releases on the label', async () => {
		const { container } = renderControlled({ initial: 1 });

		await scrub([10]);

		expect(document.activeElement).not.toBe(queryInput(container));
	});

	it('lets a label click focus the input after a scrub released off the label', async () => {
		const { container } = renderControlled({ initial: 1 });
		await scrub([200]);

		await userEvent.click(container.querySelector('label')!);

		expect(document.activeElement).toBe(queryInput(container));
	});

	it('keeps the original value and text when the binding vetoes a scrub', async () => {
		const { container, values } = renderControlled({ initial: 3, shouldAccept: false });

		await scrub([10, 20]);

		expect(values(), 'each move offered from the scrub start, not from the vetoed value').toEqual([
			13, 23
		]);

		expect(readOwner(container)).toBe('3');
		expect(queryInput(container).value).toBe('3');
	});

	it('keeps the original value and text when the binding vetoes a key press', async () => {
		const { container, values } = renderControlled({ initial: 3, shouldAccept: false });

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}');

		expect(values()).toEqual([4]);
		expect(readOwner(container)).toBe('3');
		expect(queryInput(container).value).toBe('3');
	});

	it.each([{ disabled: true }, { readonly: true }])('does not scrub with %o', async (props) => {
		const { container, values } = renderControlled({ initial: 3, ...props });

		await scrub([10, 20]);

		expect(values()).toEqual([]);
		expect(queryInput(container).value).toBe('3');
	});

	it.each([{ disabled: true }, { readonly: true }])('does not step with %o', async (props) => {
		const { container, values } = renderControlled({ initial: 3, ...props });
		queryInput(container).focus();

		await userEvent.keyboard('{ArrowUp}');

		expect(values()).toEqual([]);
		expect(queryInput(container).value).toBe('3');
	});

	it.each([{ disabled: true }, { readonly: true }])('drops the resize cursor with %o', (props) => {
		const { container } = renderControlled({ initial: 3, ...props });

		expect(container.querySelector('label')).not.toHaveClass('cursor-ew-resize');
	});

	it('drops the resize cursor and dims the label inside a disabled fieldset', () => {
		const { container } = renderInDisabledFieldset();

		const label = container.querySelector('label')!;
		const style = getComputedStyle(label);
		expect(style.cursor).toBe('auto');
		expect(style.touchAction).toBe('auto');
		expect(style.userSelect).toBe('auto');
		expect(style.color).toBe(resolveTextColor('text-disabled-dark'));
	});

	it('marks a scrubbable label with the resize cursor', () => {
		const { container } = render(NumberField, { props: { label: 'Speed' } });

		const label = container.querySelector('label')!;
		expect(label).toHaveClass('cursor-ew-resize', 'select-none');
		expect(getComputedStyle(label).touchAction).toBe('none');
	});

	it('reflects a scrub in a two-way bound parent', async () => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', initial: 1 } });

		await scrub([10, 20]);

		expect(readOwner(container)).toBe('21');
		expect(queryInput(container).value).toBe('21');
	});

	it.each<{ by: string; props: ComponentProps<typeof NumberField> }>([
		{ by: 'label', props: { label: 'Speed' } },
		{ by: 'aria-label', props: { 'aria-label': 'Speed' } },
		{ by: 'aria-labelledby', props: { 'aria-labelledby': 'speed-name' } }
	])('renders named by $by without a console warning', ({ props }) => {
		const warn = vi.spyOn(console, 'warn');
		onTestFinished(() => warn.mockRestore());

		render(NumberField, { props });

		expect(warn).not.toHaveBeenCalled();
	});

	it('requires an accessible name', () => {
		// @ts-expect-error no label, aria-label, or aria-labelledby
		const props: ComponentProps<typeof NumberField> = { value: 0 };
		expect(props).toBeDefined();
	});

	it('requires a visible label for a hint', () => {
		// @ts-expect-error hint with aria-label and no visible label
		const props: ComponentProps<typeof NumberField> = { 'aria-label': 'Speed', hint: 'Tip' };
		expect(props).toBeDefined();
	});
});

describe('NumberField hint', () => {
	const HINT = 'Shown beside the label';

	it('names an info button after the label', async () => {
		render(NumberField, { props: { label: 'Speed', hint: HINT, value: 1 } });

		await expect.element(page.getByRole('button', { name: 'About Speed' })).toBeInTheDocument();
	});

	it('describes the control by the hint while the tooltip is closed', async () => {
		render(NumberField, { props: { label: 'Speed', hint: HINT, value: 1 } });

		expect(page.getByRole('tooltip').query()).toBeNull();
		await expect
			.element(page.getByRole('spinbutton', { name: 'Speed' }))
			.toHaveAccessibleDescription(HINT);
	});

	it('shows the hint in a tooltip when the button takes focus', async () => {
		render(NumberField, { props: { label: 'Speed', hint: HINT, value: 1 } });

		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'About Speed' })).toHaveFocus();
		await expect.element(page.getByRole('tooltip')).toHaveTextContent(HINT);
	});

	it('renders no button and no description without a hint', async () => {
		render(NumberField, { props: { label: 'Speed', value: 1 } });

		expect(page.getByRole('button', { name: 'About Speed' }).query()).toBeNull();
		await expect
			.element(page.getByRole('spinbutton', { name: 'Speed' }))
			.not.toHaveAttribute('aria-describedby');
	});

	it('describes an inset field by the hint and puts the button after the frame', async () => {
		const { container } = render(NumberField, {
			props: { label: 'X', labelPlacement: 'inset', hint: HINT, value: 1 }
		});

		await expect
			.element(page.getByRole('spinbutton', { name: 'X' }))
			.toHaveAccessibleDescription(HINT);

		const frameRight = queryFrame(container).getBoundingClientRect().right;
		const buttonLeft = page
			.getByRole('button', { name: 'About X' })
			.element()
			.getBoundingClientRect().left;

		expect(buttonLeft).toBeGreaterThanOrEqual(frameRight);
	});

	it('lists the consumer description before the hint', async () => {
		render(NumberField, {
			props: { label: 'Speed', hint: HINT, value: 1, id: 'speed', 'aria-describedby': 'note' }
		});

		await expect
			.element(page.getByRole('spinbutton', { name: 'Speed' }))
			.toHaveAttribute('aria-describedby', 'note speed-hint');
	});

	it('does not scrub when a drag starts on the hint button', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', hint: HINT, initial: 5 }
		});

		const selector = 'button[aria-label="About Speed"]';

		await commands.mouseMove(selector, { x: 5, y: MIDDLE });
		await commands.mouseDown();
		await commands.mouseMove(selector, { x: 5 + 40, y: MIDDLE });
		await commands.mouseUp();

		expect(readOwner(container)).toBe('5');
		expect(queryInput(container).value).toBe('5');
	});
});

describe('NumberField suffix', () => {
	it('renders the suffix text and describes the input by it', async () => {
		render(NumberField, { props: { label: 'Length', suffix: 'mm', value: 1 } });

		await expect.element(page.getByText('mm', { exact: true })).toBeInTheDocument();
		await expect
			.element(page.getByRole('spinbutton', { name: 'Length' }))
			.toHaveAccessibleDescription('mm');
	});

	it('puts the suffix after the input, inside a group that wears the frame', () => {
		const { container } = render(NumberField, {
			props: { label: 'Length', suffix: 'mm', value: 1 }
		});

		const field = queryInput(container);
		const group = field.parentElement!;

		expect(group).toHaveClass('input');
		expect(field.getBoundingClientRect().right).toBeLessThanOrEqual(
			page.getByText('mm', { exact: true }).element().getBoundingClientRect().left
		);

		expect(getComputedStyle(field).borderTopWidth).toBe('0px');
	});

	it('keeps typing writing the value', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Length', suffix: 'mm', initial: 1 }
		});

		await page.getByRole('spinbutton', { name: 'Length' }).fill('42');

		expect(readOwner(container)).toBe('42');
	});

	it('keeps a label scrub writing the value', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Length', suffix: 'mm', initial: 5 }
		});

		await scrub([10, 20, 30]);

		expect(readOwner(container)).toBe('35');
	});

	it('lists the consumer description, then the hint, then the suffix', async () => {
		render(NumberField, {
			props: {
				label: 'Length',
				hint: 'Tip length',
				suffix: 'mm',
				value: 1,
				id: 'length',
				'aria-describedby': 'note'
			}
		});

		await expect
			.element(page.getByRole('spinbutton', { name: 'Length' }))
			.toHaveAttribute('aria-describedby', 'note length-hint length-suffix');
	});

	it('gives an inset group the left padding the input took', () => {
		const { container } = render(NumberField, {
			props: { label: 'X', labelPlacement: 'inset', suffix: 'mm', value: 1 }
		});

		const group = queryInput(container).parentElement!;

		expect(getComputedStyle(group).paddingLeft).toBe('28px');
	});
});

describe('NumberField stepper', () => {
	it('steps up by step on a press of the up button', () => {
		const { container, values } = renderControlled({ initial: 5, step: 0.5 });

		press(queryStepButton(container, 'up'));

		expect(values()).toEqual([5.5]);
	});

	it('steps down by step on a press of the down button', () => {
		const { container, values } = renderControlled({ initial: 5, step: 0.5 });

		press(queryStepButton(container, 'down'));

		expect(values()).toEqual([4.5]);
	});

	it('clamps a press to max', () => {
		const { container, values } = renderControlled({ initial: 9.5, max: 10 });

		press(queryStepButton(container, 'up'));

		expect(values()).toEqual([10]);
	});

	it('writes nothing on a press while disabled', () => {
		const { container, values } = renderControlled({ initial: 5, disabled: true });

		press(queryStepButton(container, 'up'));

		expect(values()).toEqual([]);
	});

	it('writes nothing on a press inside a disabled fieldset', () => {
		const { container, values } = renderInDisabledFieldset();

		press(queryStepButton(container, 'up'));

		expect(values()).toEqual([]);
	});

	it('hides the stepper inside a disabled fieldset', () => {
		const { container } = renderInDisabledFieldset();

		const stepper = container.querySelector('[data-number-stepper]')!;

		expect(getComputedStyle(stepper).visibility).toBe('hidden');
	});

	it.each<{
		name: string;
		lock: Pick<ComponentProps<typeof NumberField>, 'disabled' | 'readonly'>;
	}>([
		{ name: 'an editable', lock: {} },
		{ name: 'a disabled', lock: { disabled: true } },
		{ name: 'a readonly', lock: { readonly: true } }
	])('keeps the width of $name content-sized field on hover', async ({ lock }) => {
		await parkPointer();
		const { container } = render(NumberField, {
			props: { label: 'Length', suffix: 'mm', class: 'w-fit', value: 1, ...lock }
		});
		const frame = queryFrame(container);
		const widthAtRest = frame.getBoundingClientRect().width;

		await userEvent.hover(frame);

		expect(frame.getBoundingClientRect().width).toBe(widthAtRest);
	});

	it('fills the compact frame inside its border, flush right and full height', () => {
		const { container } = render(NumberField, { props: { label: 'Length', value: 1 } });

		expect(measureStepperInset(container)).toEqual({ right: 0, top: 0, bottom: 0 });
	});

	it('repeats every 60 ms once a press is held past 400 ms', () => {
		useFakeTimers();
		const { container, values } = renderControlled({ initial: 5 });

		hold(queryStepButton(container, 'up'));
		vi.advanceTimersByTime(520);

		expect(values(), 'one step on press, then repeats at 460 and 520 ms').toEqual([6, 7, 8]);
	});

	it('stops repeating once the press is released', () => {
		useFakeTimers();
		const { container, values } = renderControlled({ initial: 5 });
		hold(queryStepButton(container, 'up'));
		vi.advanceTimersByTime(460);

		window.dispatchEvent(new PointerEvent('pointerup'));
		vi.advanceTimersByTime(1000);

		expect(values()).toEqual([6, 7]);
	});

	it('draws the stepper last in the frame, right of a suffix', async () => {
		const { container } = render(NumberField, {
			props: { label: 'Length', suffix: 'mm', value: 1 }
		});

		const suffix = page.getByText('mm', { exact: true });
		await expect.element(suffix).toBeInTheDocument();

		await userEvent.hover(queryInput(container));

		const stepper = container.querySelector('[data-number-stepper]')!;
		expect(stepper.parentElement!.lastElementChild).toBe(stepper);
		expect(suffix.element().getBoundingClientRect().right).toBeLessThanOrEqual(
			stepper.getBoundingClientRect().left
		);
	});

	it('keeps the stepper out of the tab order and hidden from assistive technology', () => {
		const { container } = render(NumberField, { props: { label: 'Length', value: 1 } });

		expect(queryStepButton(container, 'up').tabIndex).toBe(-1);
		expect(container.querySelector('[data-number-stepper]')).toHaveAttribute('aria-hidden', 'true');
	});
});

describe('NumberField action', () => {
	const SHARED_BORDER_PX = 1;
	const HINT_GAP_PX = 4;

	it("joins the action to the frame's right edge, after the stepper", () => {
		const { container, reset } = renderAction();

		const group = queryFrame(container);
		expect(group.lastElementChild, 'the stepper stays last in the frame').toBe(
			container.querySelector('[data-number-stepper]')
		);

		expect(
			reset.element().getBoundingClientRect().left,
			'the action overlaps the frame border'
		).toBe(group.getBoundingClientRect().right - SHARED_BORDER_PX);
	});

	it("draws the action as a square at the frame's height", () => {
		const { container, reset } = renderAction();

		const { width, height } = reset.element().getBoundingClientRect();
		const frameHeight = queryFrame(container).getBoundingClientRect().height;
		expect([width, height]).toStrictEqual([frameHeight, frameHeight]);
	});

	it("draws a bordered button in the frame's border color over the gray-1 fill", () => {
		const { container, reset } = renderAction();
		const probe = document.createElement('span');
		probe.className = 'bg-gray-1';
		document.body.append(probe);
		onTestFinished(() => probe.remove());

		const action = getComputedStyle(reset.element());
		expect([action.borderTopColor, action.backgroundColor]).toStrictEqual([
			getComputedStyle(queryFrame(container)).borderTopColor,
			getComputedStyle(probe).backgroundColor
		]);
	});

	it('squares the corners where the frame and the action meet', () => {
		const { container, reset } = renderAction();

		const group = getComputedStyle(queryFrame(container));
		const action = getComputedStyle(reset.element());
		expect([
			group.borderTopRightRadius,
			group.borderBottomRightRadius,
			action.borderTopLeftRadius,
			action.borderBottomLeftRadius
		]).toStrictEqual(['0px', '0px', '0px', '0px']);
	});

	it('draws the frame and its focus ring above the action while the input has focus', () => {
		const { container, reset } = renderAction();

		queryInput(container).focus();

		const joined = reset.element().parentElement!;
		expect([
			getComputedStyle(queryFrame(container)).zIndex,
			getComputedStyle(joined).zIndex
		]).toStrictEqual(['3', '1']);
	});

	it('runs onclick on a click', async () => {
		const { reset, onclick } = renderAction();

		await userEvent.click(reset);

		expect(onclick).toHaveBeenCalledTimes(1);
	});

	it('shows the label in a tooltip while the pointer rests on the button', async () => {
		const { reset } = renderAction();

		await userEvent.hover(reset);

		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Reset');
	});

	it('keeps a disabled action focusable and marks it aria-disabled', async () => {
		const { reset } = renderAction({ isActionDisabled: true });

		await expect.element(reset).toHaveAttribute('aria-disabled', 'true');
		await expect.element(reset).not.toHaveAttribute('disabled');
	});

	it('ignores a click on a disabled action', async () => {
		const { reset, onclick } = renderAction({ isActionDisabled: true });

		await userEvent.click(reset, { force: true });

		expect(onclick).not.toHaveBeenCalled();
	});

	it('disables the action with its field', async () => {
		const { reset } = renderAction({ disabled: true });

		await expect.element(reset).toBeDisabled();
	});

	it("puts the frame and the action in one cell, the row's last child", () => {
		const { container, reset } = renderAction();

		const cell = container.querySelector('.field-row')!.lastElementChild!;
		expect([...cell.children]).toStrictEqual([
			queryFrame(container),
			reset.element().parentElement
		]);
	});

	it("leaves the frame the row's last child without an action", () => {
		const { container } = render(NumberField, { props: { label: 'Length', value: 1 } });

		const row = container.querySelector('.field-row')!;
		expect(row.lastElementChild).toBe(queryFrame(container));
	});

	it('joins an inset action to the frame and draws the hint button after it', () => {
		const { container, reset } = renderAction({
			labelPlacement: 'inset',
			hint: 'Shown beside the label'
		});

		const resetBox = reset.element().getBoundingClientRect();
		const about = page.getByRole('button', { name: 'About X' }).element();
		expect([
			resetBox.left - queryFrame(container).getBoundingClientRect().right,
			about.getBoundingClientRect().left - resetBox.right
		]).toStrictEqual([-SHARED_BORDER_PX, HINT_GAP_PX]);
	});
});

describe('NumberField action text', () => {
	const LONGEST_TEXT = '-180.0°';

	function renderMeasuredText(options: ActionOptions & { text: string }) {
		const { container, reset } = renderAction(options);
		const button = reset.element().getBoundingClientRect();
		const text = [...reset.element().querySelectorAll('span')].find(
			(span) => span.childElementCount === 0 && span.textContent === options.text
		)!;
		const { left, right } = text.getBoundingClientRect();
		const range = document.createRange();
		range.selectNodeContents(text);
		const glyphs = range.getBoundingClientRect();
		return {
			container,
			reset,
			text,
			button,
			box: { left, right },
			endInset: button.right - glyphs.right
		};
	}

	it("draws the text after the icon, at the frame's height", () => {
		const { container, reset, button, box } = renderMeasuredText({ text: '90°' });

		const icon = reset.element().querySelector('svg')!.getBoundingClientRect();
		expect(box.left).toBeGreaterThan(icon.right);
		expect(box.right).toBeLessThan(button.right);
		expect(button.height).toBe(queryFrame(container).getBoundingClientRect().height);
	});

	it('sets the text in 12 px Roboto Mono with tabular figures', () => {
		const { text } = renderMeasuredText({ text: '90°' });

		const { fontFamily, fontSize, fontVariantNumeric } = getComputedStyle(text);
		expect(fontFamily).toContain('Roboto Mono');
		expect({ fontSize, fontVariantNumeric }).toStrictEqual({
			fontSize: '12px',
			fontVariantNumeric: 'tabular-nums'
		});
	});

	it('holds the width of longestText for a shorter text, aligned right', () => {
		const long = renderMeasuredText({ text: LONGEST_TEXT, longestText: LONGEST_TEXT });
		long.container.remove();
		const short = renderMeasuredText({ text: '0°', longestText: LONGEST_TEXT });
		short.container.remove();
		const unheld = renderMeasuredText({ text: '0°' });

		expect(short.button.width).toBe(long.button.width);
		expect(unheld.button.width, 'without longestText').toBeLessThan(short.button.width);
		expect(Math.abs(short.endInset - long.endInset), 'px between text ends').toBeLessThan(0.5);
	});

	it('widens for a text longer than longestText', () => {
		const held = renderMeasuredText({ text: '0°', longestText: '90°' });
		held.container.remove();
		const longer = renderMeasuredText({ text: LONGEST_TEXT, longestText: '90°' });

		expect(longer.button.width).toBeGreaterThan(held.button.width);
		expect(longer.endInset, 'px from the text to the button edge').toBeGreaterThan(0);
	});

	it('stays named by its label', async () => {
		const { reset } = renderAction({ text: '90°', longestText: LONGEST_TEXT });

		await expect.element(reset).toHaveAccessibleName('Reset');
	});

	it('dims the text with the icon when the action is disabled', () => {
		const { reset, text } = renderMeasuredText({ text: '90°', isActionDisabled: true });

		const dimmed = resolveTextColor('text-gray-4');
		expect([
			getComputedStyle(text).color,
			getComputedStyle(reset.element().querySelector('svg')!).color
		]).toStrictEqual([dimmed, dimmed]);
	});
});

describe('NumberField state', () => {
	it('sets aria-invalid and data-field-state on an error', async () => {
		render(NumberField, { props: { label: 'Speed', state: 'error', value: 1 } });

		const field = page.getByRole('spinbutton', { name: 'Speed' });
		await expect.element(field).toHaveAttribute('aria-invalid', 'true');
		await expect.element(field).toHaveAttribute('data-field-state', 'error');
	});

	it('marks a warn without aria-invalid', async () => {
		render(NumberField, { props: { label: 'Speed', state: 'warn', value: 1 } });

		const field = page.getByRole('spinbutton', { name: 'Speed' });
		await expect.element(field).not.toHaveAttribute('aria-invalid');
		await expect.element(field).toHaveAttribute('data-field-state', 'warn');
	});

	it('sets neither attribute without a state', async () => {
		render(NumberField, { props: { label: 'Speed', value: 1 } });

		const field = page.getByRole('spinbutton', { name: 'Speed' });
		await expect.element(field).not.toHaveAttribute('aria-invalid');
		await expect.element(field).not.toHaveAttribute('data-field-state');
	});

	it.each<{ field: string; suffix?: string }>([
		{ field: 'a bare field', suffix: undefined },
		{ field: 'a suffixed field', suffix: 'm' }
	])('draws distinct warn and error borders on the frame of $field', ({ suffix }) => {
		function resolveFrameBorderColor(state: ComponentProps<typeof NumberField>['state']) {
			const screen = render(NumberField, { props: { label: 'Speed', suffix, state, value: 1 } });
			const color = getComputedStyle(queryFrame(screen.container)).borderTopColor;
			screen.unmount();
			return color;
		}

		const warnColor = resolveFrameBorderColor('warn');
		const errorColor = resolveFrameBorderColor('error');
		const noneColor = resolveFrameBorderColor(undefined);

		expect(warnColor).not.toBe(noneColor);
		expect(errorColor).not.toBe(noneColor);
		expect(warnColor).not.toBe(errorColor);
	});
});

describe('NumberField label gap', () => {
	it('leaves 8 px between the label and the frame, so the focus ring clears the label', () => {
		const { container } = render(NumberField, { props: { label: 'Speed', value: 1 } });
		const labelRight = container.querySelector('label')!.getBoundingClientRect().right;
		const frameLeft = queryFrame(container).getBoundingClientRect().left;

		expect(frameLeft - labelRight).toBe(8);
	});
});

describe('NumberField suffix size', () => {
	it("draws a suffixed field's frame at the bare field's frame height and text size", () => {
		const bare = render(NumberField, { props: { label: 'Speed', value: 1 } });
		const bareHeight = queryFrame(bare.container).getBoundingClientRect().height;
		const bareFontSize = getComputedStyle(queryInput(bare.container)).fontSize;
		bare.unmount();

		const suffixed = render(NumberField, { props: { label: 'Speed', suffix: 'mm', value: 1 } });

		expect(queryFrame(suffixed.container).getBoundingClientRect().height).toBe(bareHeight);
		expect(getComputedStyle(queryInput(suffixed.container)).fontSize).toBe(bareFontSize);
	});
});

describe('NumberField typing', () => {
	it('stays empty and writes nothing when cleared', async () => {
		const { container, values } = renderFiltered(clampToTwo);

		await userEvent.clear(queryInput(container));

		await expect.element(queryInput(container)).toHaveFocus();
		expect(queryInput(container).value).toBe('');
		expect(values()).toEqual([]);
		expect(readOwner(container)).toBe('25');
	});

	it('never writes undefined into a plain binding', async () => {
		const { container } = render(BoundNumberField, { props: { label: 'Speed', initial: 20 } });

		await userEvent.clear(queryInput(container));

		expect(readOwner(container)).toBe('20');
		expect(queryInput(container).value).toBe('');
	});

	it('writes undefined when a clearable field is emptied, and keeps it empty', async () => {
		const { container, values } = renderControlled({ initial: 20, clearable: true });

		await userEvent.clear(queryInput(container));

		await expect.element(queryInput(container)).toHaveFocus();
		expect(queryInput(container).value).toBe('');
		expect(values()).toEqual([undefined]);
		expect(readOwner(container)).toBe('undefined');
	});

	it('takes the number typed after a clearable field was emptied', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', initial: 20, clearable: true }
		});

		await userEvent.clear(queryInput(container));
		await userEvent.keyboard('35');

		expect(readOwner(container)).toBe('35');
		expect(queryInput(container).value).toBe('35');
	});

	it('writes nothing for a lone minus in a clearable field', async () => {
		const { container, values } = renderControlled({ initial: 20, clearable: true });
		queryInput(container).select();

		await userEvent.keyboard('-');

		expect(queryInput(container).validity.badInput).toBe(true);
		expect(queryInput(container).value).toBe('');
		expect(values()).toEqual([]);
		expect(readOwner(container)).toBe('20');
	});

	it('takes a negative number typed after a lone minus in a clearable field', async () => {
		const { container } = render(BoundNumberField, {
			props: { label: 'Speed', initial: 20, clearable: true }
		});

		queryInput(container).select();

		await userEvent.keyboard('-5');

		expect(readOwner(container)).toBe('-5');
	});

	it('shows the bound number on blur when the binding vetoes the empty write', async () => {
		const { container, values } = renderControlled({
			initial: 20,
			clearable: true,
			shouldAccept: false
		});

		await userEvent.clear(queryInput(container));
		expect(values()).toEqual([undefined]);
		await userEvent.tab();

		expect(queryInput(container).value).toBe('20');
	});

	it('shows what was typed while the binding clamps each partial number', async () => {
		const { container, values } = renderFiltered(clampToTwo);

		await userEvent.clear(queryInput(container));
		await userEvent.keyboard('150');

		expect(queryInput(container).value).toBe('150');
		expect(values()).toEqual([1, 15, 150]);
		expect(readOwner(container)).toBe('150');
	});

	it('shows what was typed while the binding rejects a partial number', async () => {
		const { container } = renderFiltered(rejectZero, 7);

		await userEvent.clear(queryInput(container));
		await userEvent.keyboard('0.5');

		expect(queryInput(container).value).toBe('0.5');
		expect(readOwner(container)).toBe('0.5');
	});

	it('shows the clamped bound value on blur', async () => {
		const { container } = renderFiltered(clampToTwo);

		await userEvent.clear(queryInput(container));
		await userEvent.keyboard('1');
		expect(queryInput(container).value).toBe('1');

		await userEvent.tab();

		expect(queryInput(container).value).toBe('2');
		expect(readOwner(container)).toBe('2');
	});

	it('steps from the typed number, not the bound value', async () => {
		const { container } = renderFiltered(rejectZero, 7);

		await userEvent.clear(queryInput(container));
		await userEvent.keyboard('0{ArrowUp}');

		expect(queryInput(container).value).toBe('1');
		expect(readOwner(container)).toBe('1');
	});

	it('replaces the selected number when the value changes between the selection and the first key', async () => {
		const { container, rerender } = render(NumberField, {
			props: { label: 'Speed', value: 300.12 }
		});

		await userEvent.click(queryInput(container));
		queryInput(container).select();
		await rerender({ value: 300.15 });
		await userEvent.keyboard('600');

		expect(queryInput(container).value).toBe('600');
	});

	it('shows the latest value on blur when nothing was typed', async () => {
		const { container, rerender } = render(NumberField, {
			props: { label: 'Speed', value: 300.12 }
		});

		await userEvent.click(queryInput(container));
		await rerender({ value: 300.15 });
		expect(queryInput(container).value, 'the focused field holds its number').toBe('300.12');
		await userEvent.tab();

		expect(queryInput(container).value, 'the blurred field follows the value').toBe('300.15');
	});

	it('writes each arrow key step and shows it', async () => {
		const { container, values } = renderFiltered(clampToTwo);

		await userEvent.click(queryInput(container));
		await userEvent.keyboard('{ArrowUp}{ArrowUp}');

		expect(values()).toEqual([26, 27]);
		expect(queryInput(container).value).toBe('27');
	});

	it('writes each scrub step and shows it', async () => {
		const { container, values } = renderFiltered(clampToTwo);

		await scrub([6, 7, 8]);

		expect(values()).toEqual([31, 32, 33]);
		expect(queryInput(container).value).toBe('33');
	});
});
