import type { ComponentProps } from 'svelte';

import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import '../../../../test/tailwind.css';
import Checkbox from '../Checkbox.svelte';
import BoundCheckbox from './fixtures/BoundCheckbox.svelte';

const LABEL = 'Start feed automatically';
const HINT = 'Starts the stream when the widget opens';

const owner = (container: Element) => container.querySelector('[data-testid="owner"]')?.textContent;
const box = (container: Element) => container.querySelector('[role="checkbox"] > span')!;

function colorOf(className: string) {
	const probe = document.createElement('span');
	probe.className = className;
	document.body.append(probe);
	const { color } = getComputedStyle(probe);
	probe.remove();
	return color;
}

describe('Checkbox', () => {
	it('names the box by its label', async () => {
		render(Checkbox, { props: { label: LABEL } });

		await expect.element(page.getByRole('checkbox', { name: LABEL })).toBeInTheDocument();
	});

	it('draws the label at 12 px in the subtle-1 text color, after the box', () => {
		const { container } = render(Checkbox, { props: { label: LABEL } });
		const label = container.querySelector('label')!;

		expect(getComputedStyle(label).fontSize).toBe('12px');
		expect(getComputedStyle(label).color).toBe(colorOf('text-subtle-1'));
		expect(container.querySelector('[role="checkbox"]')?.nextElementSibling).toBe(
			label.parentElement
		);
	});

	it('draws a 14 px box', () => {
		const { container } = render(Checkbox, { props: { label: LABEL } });
		const { width, height } = box(container).getBoundingClientRect();

		expect([width, height]).toEqual([14, 14]);
	});

	it('takes its accessible name from aria-label without a label', async () => {
		const { container } = render(Checkbox, { props: { 'aria-label': 'Select all' } });

		await expect.element(page.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument();
		expect(container.querySelector('label')).toBeNull();
	});

	it('writes a press through the binding', async () => {
		const { container } = render(BoundCheckbox, { props: { label: LABEL } });
		const checkbox = page.getByRole('checkbox', { name: LABEL });

		await checkbox.click();
		await expect.element(checkbox).toHaveAttribute('aria-checked', 'true');
		expect(owner(container)).toBe('{"checked":true,"indeterminate":false}');

		await checkbox.click();
		expect(owner(container)).toBe('{"checked":false,"indeterminate":false}');
	});

	it('toggles when the label is pressed', async () => {
		const { container } = render(BoundCheckbox, { props: { label: LABEL } });

		await page.getByText(LABEL).click();
		expect(owner(container)).toBe('{"checked":true,"indeterminate":false}');
	});

	it('reads mixed while indeterminate, and a press checks it', async () => {
		const { container } = render(BoundCheckbox, {
			props: { label: LABEL, initialIndeterminate: true }
		});
		const checkbox = page.getByRole('checkbox', { name: LABEL });

		await expect.element(checkbox).toHaveAttribute('aria-checked', 'mixed');
		await checkbox.click();
		expect(owner(container)).toBe('{"checked":true,"indeterminate":false}');
	});

	it('does not toggle while disabled, and dims the label', async () => {
		const { container } = render(BoundCheckbox, { props: { label: LABEL, disabled: true } });
		const checkbox = page.getByRole('checkbox', { name: LABEL });

		await expect.element(checkbox).toBeDisabled();
		await checkbox.click({ force: true });
		expect(owner(container)).toBe('{"checked":false,"indeterminate":false}');
		expect(getComputedStyle(container.querySelector('label')!).color).toBe(
			colorOf('text-disabled-dark')
		);
	});

	it('dims the box and the label with aria-disabled', () => {
		const { container } = render(BoundCheckbox, {
			props: { label: LABEL, 'aria-disabled': 'true' }
		});
		const swatch = (className: string) => {
			const probe = document.createElement('span');
			probe.className = className;
			document.body.append(probe);
			const { backgroundColor, borderColor } = getComputedStyle(probe);
			probe.remove();
			return { backgroundColor, borderColor };
		};
		const expected = swatch('bg-disabled-light border-disabled-dark');

		expect(getComputedStyle(box(container)).backgroundColor).toBe(expected.backgroundColor);
		expect(getComputedStyle(box(container)).borderColor).toBe(expected.borderColor);
		expect(getComputedStyle(container.querySelector('label')!).color).toBe(
			colorOf('text-disabled-dark')
		);
		expect(getComputedStyle(container.querySelector('label')!).cursor).toBe('not-allowed');
	});

	it('requires an accessible name', () => {
		// @ts-expect-error no label, aria-label, or aria-labelledby
		const props: ComponentProps<typeof Checkbox> = { checked: false };
		expect(props).toBeDefined();
	});

	it('requires a visible label for a hint', () => {
		// @ts-expect-error hint with aria-label and no visible label
		const props: ComponentProps<typeof Checkbox> = { 'aria-label': 'Select all', hint: 'Tip' };
		expect(props).toBeDefined();
	});
});

describe('Checkbox hint and state', () => {
	it('describes the box by the hint', async () => {
		render(Checkbox, { props: { label: LABEL, hint: HINT } });

		await expect.element(page.getByRole('button', { name: `About ${LABEL}` })).toBeInTheDocument();
		await expect
			.element(page.getByRole('checkbox', { name: LABEL }))
			.toHaveAccessibleDescription(HINT);
	});

	it('lists the consumer description before the hint', async () => {
		render(Checkbox, { props: { label: LABEL, hint: HINT, 'aria-describedby': 'outside' } });

		const describedBy = page
			.getByRole('checkbox', { name: LABEL })
			.element()
			.getAttribute('aria-describedby');
		expect(describedBy?.split(' ').at(0)).toBe('outside');
	});

	it('sets aria-invalid and the danger-dark border on an error', async () => {
		const { container } = render(Checkbox, { props: { label: LABEL, state: 'error' } });

		await expect
			.element(page.getByRole('checkbox', { name: LABEL }))
			.toHaveAttribute('aria-invalid', 'true');
		expect(getComputedStyle(box(container)).borderColor).toBe(colorOf('text-danger-dark'));
	});

	it('draws the warning-dark border on a warn, without aria-invalid', async () => {
		const { container } = render(Checkbox, { props: { label: LABEL, state: 'warn' } });

		await expect
			.element(page.getByRole('checkbox', { name: LABEL }))
			.not.toHaveAttribute('aria-invalid');
		expect(getComputedStyle(box(container)).borderColor).toBe(colorOf('text-warning-dark'));
	});
});
