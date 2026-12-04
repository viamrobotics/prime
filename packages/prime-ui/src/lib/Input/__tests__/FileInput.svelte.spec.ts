import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import { readBorderColor, resolveUtilityColor } from '../../../../test/computed-style.ts';
import { queryInput } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import { waitForTimers } from '../../../../test/waits.ts';
import FileInput from '../FileInput.svelte';
import BoundFileInput from './fixtures/BoundFileInput.svelte';
import ControlledFileInput from './fixtures/ControlledFileInput.svelte';
import FormFileInput from './fixtures/FormFileInput.svelte';
import UndefinedFileInput from './fixtures/UndefinedFileInput.svelte';

const LONG_NAME = `${'a-very-long-recording-name-'.repeat(8)}.wav`;

function queryFrame(container: Element) {
	return container.querySelector('div')!;
}

function queryShown(container: Element) {
	return queryFrame(container).querySelector('span:not([aria-hidden])')!;
}

function queryPrompt(container: Element) {
	return queryFrame(container).querySelector(':scope > span[aria-hidden="true"]')!;
}

function createAudio(name: string) {
	return new File(['audio'], name, { type: 'audio/wav' });
}

describe('FileInput', () => {
	it('takes its width from a consumer class on the frame', () => {
		const { container } = render(FileInput, { props: { 'aria-label': 'Upload', class: 'w-64' } });

		expect(queryFrame(container).getBoundingClientRect().width).toBe(256);
	});

	it('rings the frame through focus-ring-within while the native input has focus', async () => {
		const { container } = render(FileInput, { props: { 'aria-label': 'Upload', class: 'w-40' } });
		expect(getComputedStyle(queryFrame(container)).outlineWidth, 'no ring before focus').not.toBe(
			'2px'
		);

		await userEvent.click(container);
		expect(document.activeElement, 'clicking beside the frame leaves the input unfocused').not.toBe(
			queryInput(container)
		);

		await userEvent.tab();

		expect(document.activeElement, 'Tab lands on the native input').toBe(queryInput(container));
		expect(getComputedStyle(queryFrame(container)).outlineWidth, 'the frame is ringed').toBe('2px');
	});

	it.each([
		{ multiple: false, prompt: 'Choose file' },
		{ multiple: true, prompt: 'Choose files' }
	])('multiple $multiple prompts $prompt', ({ multiple, prompt }) => {
		const { container } = render(FileInput, { props: { 'aria-label': 'Upload', multiple } });

		expect(queryPrompt(container).textContent.trim()).toBe(prompt);
	});

	it('renders children in place of the default prompt', () => {
		const { container } = render(FileInput, {
			props: {
				'aria-label': 'Upload',
				children: createRawSnippet(() => ({ render: () => '<span>Browse</span>' }))
			}
		});

		expect(queryPrompt(container).textContent.trim()).toBe('Browse');
	});

	it('shows the placeholder while no file is chosen, and no clear button', async () => {
		render(FileInput, { props: { 'aria-label': 'Upload', placeholder: 'Nothing yet' } });

		await expect.element(page.getByText('Nothing yet')).toBeInTheDocument();
		expect(page.getByRole('button', { name: 'Clear selection' }).query()).toBeNull();
	});

	it('forwards accept, multiple, name, and required to the native file input', () => {
		const { container } = render(FileInput, {
			props: {
				'aria-label': 'Upload',
				accept: '.wav,.mp3',
				multiple: true,
				name: 'clip',
				required: true
			}
		});

		expect(queryInput(container).type).toBe('file');
		expect(queryInput(container).accept).toBe('.wav,.mp3');
		expect(queryInput(container).multiple, 'native multiple attribute').toBe(true);
		expect(queryInput(container).name).toBe('clip');
		expect(queryInput(container).required, 'native required attribute').toBe(true);
	});

	it.each([
		{ state: 'error', dataState: 'error', invalid: 'true', border: 'border-danger-dark' },
		{ state: 'warn', dataState: 'warn', invalid: null, border: 'border-warning-dark' }
	] as const)(
		'state $state sets aria-invalid $invalid on the input and paints the frame $border',
		({ state, dataState, invalid, border }) => {
			const { container } = render(FileInput, { props: { 'aria-label': 'Upload', state } });

			expect(queryInput(container).getAttribute('data-field-state')).toBe(dataState);
			expect(queryInput(container).getAttribute('aria-invalid')).toBe(invalid);
			expect(readBorderColor(queryFrame(container))).toBe(
				resolveUtilityColor(border, 'borderTopColor')
			);
		}
	);

	it('two-way: choosing a file binds it to the owner and shows its name', async () => {
		const { container } = render(BoundFileInput);

		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		expect(readOwner(container)).toBe('greeting.wav');
		expect(queryShown(container).textContent.trim()).toBe('greeting.wav');
	});

	it('two-way: several files bind in order and show every name', async () => {
		const { container } = render(BoundFileInput, { props: { multiple: true } });

		await userEvent.upload(queryInput(container), [createAudio('one.wav'), createAudio('two.wav')]);

		expect(readOwner(container)).toBe('one.wav|two.wav');
		expect(queryShown(container).textContent.trim()).toBe('one.wav, two.wav');
	});

	it('the clear button empties the binding and the native input', async () => {
		const { container } = render(BoundFileInput);
		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		await page.getByRole('button', { name: 'Clear selection' }).click();

		expect(readOwner(container)).toBe('');
		expect(queryInput(container).files).toHaveLength(0);
		await expect.element(page.getByText('No file chosen')).toBeInTheDocument();
	});

	it('clearing moves focus to the native input before the clear button unmounts', async () => {
		const { container } = render(BoundFileInput);
		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		await page.getByRole('button', { name: 'Clear selection' }).click();

		expect(document.activeElement).toBe(queryInput(container));
	});

	it('an empty value written from outside empties the native input', async () => {
		const { container } = render(BoundFileInput);
		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		await page.getByRole('button', { name: 'Reset' }).click();

		await expect.poll(() => queryInput(container).files).toHaveLength(0);
		await expect.element(page.getByText('No file chosen')).toBeInTheDocument();
	});

	it.each([
		{ reset: 'a form reset', cancelReset: false, outcome: 'empties', bound: '', held: 0 },
		{
			reset: 'a canceled form reset',
			cancelReset: true,
			outcome: 'keeps',
			bound: 'greeting.wav',
			held: 1
		}
	])('$reset $outcome the binding and the native input', async ({ cancelReset, bound, held }) => {
		const { container } = render(FormFileInput, { props: { cancelReset } });
		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		await page.getByRole('button', { name: 'Reset form' }).click();
		await waitForTimers();

		expect(readOwner(container)).toBe(bound);
		expect(queryInput(container).files).toHaveLength(held);
	});

	it('writes nothing to the binding when a form reset unmounts it', async () => {
		const { container } = render(FormFileInput, { props: { unmountOnReset: true } });
		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		await page.getByRole('button', { name: 'Reset form' }).click();
		await waitForTimers();

		expect(container.querySelector('input[type="file"]'), 'unmounted by the reset').toBeNull();
		expect(readOwner(container)).toBe('greeting.wav');
	});

	it('truncates a long name inside a narrow frame', async () => {
		const { container } = render(BoundFileInput, { props: { class: 'w-40' } });

		await userEvent.upload(queryInput(container), createAudio(LONG_NAME));

		expect(queryShown(container).textContent.trim()).toBe(LONG_NAME);
		expect(queryFrame(container).getBoundingClientRect().width, 'the frame keeps its width').toBe(
			160
		);

		expect(queryFrame(container).scrollWidth).toBeLessThanOrEqual(
			queryFrame(container).clientWidth
		);

		expect(queryShown(container).scrollWidth, 'the name is cut short').toBeGreaterThan(
			queryShown(container).clientWidth
		);
	});

	it('disables the native input and the clear button', async () => {
		const { container } = render(FileInput, {
			props: { 'aria-label': 'Upload', disabled: true, value: [createAudio('greeting.wav')] }
		});

		expect(queryInput(container).disabled, 'native disabled attribute').toBe(true);
		await expect.element(page.getByRole('button', { name: 'Clear selection' })).toBeDisabled();
	});

	it('starts from an undefined binding without throwing, then binds the choice', async () => {
		const { container } = render(UndefinedFileInput);

		await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

		expect(readOwner(container)).toBe('["greeting.wav"]');
	});

	it.each([
		{ mode: 'accepts', accept: true, bound: 'greeting.wav', held: 1 },
		{ mode: 'vetoes', accept: false, bound: '', held: 0 }
	])(
		'controlled: a function-binding setter $mode the choice and leaves $held file in the native input',
		async ({ accept, bound, held }) => {
			const { container } = render(ControlledFileInput, { props: { accept } });

			await userEvent.upload(queryInput(container), createAudio('greeting.wav'));

			expect(readOwner(container)).toBe(bound);
			expect(queryInput(container).files).toHaveLength(held);
		}
	);
});
