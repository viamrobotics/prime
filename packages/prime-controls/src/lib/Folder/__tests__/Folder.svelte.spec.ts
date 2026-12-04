import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import Folder from '../Folder.svelte';
import BoundFolder from './fixtures/BoundFolder.svelte';
import DefaultFolder from './fixtures/DefaultFolder.svelte';
import IndicatorFolder from './fixtures/IndicatorFolder.svelte';
import UnsetFolder from './fixtures/UnsetFolder.svelte';

function queryTrigger() {
	return page.getByRole('button', { name: 'Lighting', exact: true });
}

function queryChild() {
	return page.getByText('Intensity', { exact: true });
}

function readOpen(container: Element) {
	return container.querySelector('[data-testid="open"]')!.textContent;
}

function querySummarized() {
	return page.getByRole('button', { name: /^Lighting\s*Set$/ });
}

function queryChevron() {
	return querySummarized().element().querySelector('svg')!;
}

describe('Folder', () => {
	it('names the button from the title', async () => {
		render(BoundFolder);

		await expect.element(queryTrigger()).toBeVisible();
	});

	it('is open by default and shows its children', async () => {
		render(DefaultFolder);

		await expect.element(queryTrigger()).toHaveAttribute('aria-expanded', 'true');
		await expect.element(queryChild()).toBeVisible();
	});

	it('collapses on a pointer click and hides the children', async () => {
		render(BoundFolder);

		await queryTrigger().click();

		await expect.element(queryTrigger()).toHaveAttribute('aria-expanded', 'false');
		await expect.element(queryChild()).not.toBeInTheDocument();
	});

	it('writes the binding when the pointer collapses it', async () => {
		const { container } = render(BoundFolder);

		await queryTrigger().click();

		await vi.waitFor(() => expect(readOpen(container)).toBe('false'));
	});

	it.each(['{Enter}', ' '])('toggles from the keyboard with %j', async (key) => {
		render(BoundFolder);
		(queryTrigger().element() as HTMLElement).focus();

		await userEvent.keyboard(key);
		await expect
			.element(queryTrigger(), { message: 'closed after the first key' })
			.toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard(key);
		await expect
			.element(queryTrigger(), { message: 'open after the second key' })
			.toHaveAttribute('aria-expanded', 'true');
	});

	it('hides its children when the parent sets open to false', async () => {
		render(BoundFolder, { props: { open: false } });

		await expect.element(queryChild()).not.toBeInTheDocument();
	});

	it('shows its children when the parent sets open to true', async () => {
		const screen = render(BoundFolder, { props: { open: false } });

		await screen.rerender({ open: true });

		await expect.element(queryChild()).toBeVisible();
	});

	it('does not toggle when disabled', async () => {
		const { container } = render(BoundFolder, { props: { disabled: true } });

		await queryTrigger().click({ force: true });

		await expect.element(queryTrigger()).toHaveAttribute('aria-expanded', 'true');
		expect(readOpen(container)).toBe('true');
	});

	it('puts the class prop on the root', () => {
		const { container } = render(BoundFolder, { props: { class: 'extra' } });

		expect(container.querySelector('.extra'), 'an element carries the class').not.toBeNull();
		expect(
			container.querySelector('.extra')!.contains(queryTrigger().element()),
			'the class element holds the trigger'
		).toBe(true);
	});
});

describe('Folder summary', () => {
	it('draws no summary text without one', async () => {
		render(BoundFolder);

		await expect.element(queryTrigger()).toBeVisible();

		expect(queryTrigger().element().textContent?.trim()).toBe('Lighting');
	});

	it('keeps the chevron without a summary', async () => {
		render(BoundFolder);

		await expect.element(queryTrigger()).toBeVisible();

		expect(
			queryTrigger().element().querySelector('svg'),
			'the trigger draws a chevron'
		).not.toBeNull();
	});

	it('adds the summary to the button name', async () => {
		render(BoundFolder, { props: { summary: 'Set' } });

		await expect.element(querySummarized()).toBeVisible();
	});

	it('draws the chevron before the title and the summary after it', async () => {
		render(BoundFolder, { props: { summary: 'Set' } });
		await expect.element(querySummarized()).toBeVisible();

		const title = page.getByText('Lighting', { exact: true }).element().getBoundingClientRect();
		const summary = page.getByText('Set', { exact: true }).element().getBoundingClientRect();
		const icon = queryChevron().getBoundingClientRect();

		expect(icon.right, 'the chevron ends before the title').toBeLessThanOrEqual(title.left);
		expect(summary.left, 'the summary starts after the title').toBeGreaterThan(title.right);
	});

	it('turns the chevron a quarter turn down while the folder is open', async () => {
		render(BoundFolder, { props: { summary: 'Set' } });
		await expect.element(querySummarized()).toHaveAttribute('aria-expanded', 'true');

		expect(getComputedStyle(queryChevron()).rotate).toBe('90deg');
	});

	it('returns the chevron to rest when the folder closes', async () => {
		render(BoundFolder, { props: { summary: 'Set' } });

		await querySummarized().click();

		await expect.element(querySummarized()).toHaveAttribute('aria-expanded', 'false');
		await vi.waitFor(() => expect(getComputedStyle(queryChevron()).rotate).toBe('none'));
	});
});

describe('Folder root and indicator', () => {
	it('passes an id and a data attribute to the root', () => {
		const { container } = render(Folder, {
			props: { title: 'Lighting', id: 'lighting-root', 'data-extra': 'yes' }
		});

		const root = container.firstElementChild!;
		expect(root).toHaveAttribute('id', 'lighting-root');
		expect(root).toHaveAttribute('data-extra', 'yes');
	});

	it('mounts open with a binding that starts undefined and warns of nothing', async () => {
		const error = vi.spyOn(console, 'error');
		onTestFinished(() => error.mockRestore());

		render(UnsetFolder);

		await expect.element(queryTrigger()).toHaveAttribute('aria-expanded', 'true');
		await expect.element(queryChild()).toBeVisible();
		expect(error).not.toHaveBeenCalled();
	});

	it('draws the indicator in place of the chevron and flips it on toggle', async () => {
		render(IndicatorFolder);

		const indicator = page.getByTestId('indicator');
		await expect.element(indicator).toHaveTextContent('Hide');
		expect(queryTrigger().element().querySelector('svg'), 'no default chevron').toBeNull();

		await queryTrigger().click();

		await expect.element(indicator).toHaveTextContent('Show');
	});

	it('draws the indicator before the title in place of the chevron and keeps the summary', async () => {
		render(IndicatorFolder, { props: { summary: 'Set' } });

		const indicator = page.getByTestId('indicator');
		await expect.element(indicator).toHaveTextContent('Hide');
		const summary = page.getByText('Set', { exact: true }).element().getBoundingClientRect();

		const button = page.getByRole('button', { name: /^Lighting\s*Set/ }).element();

		expect(button.querySelector('svg'), 'no default chevron').toBeNull();
		expect(indicator.element().getBoundingClientRect().right).toBeLessThanOrEqual(
			page.getByText('Lighting', { exact: true }).element().getBoundingClientRect().left
		);

		expect(summary.left, 'the summary keeps its place after the title').toBeGreaterThan(
			page.getByText('Lighting', { exact: true }).element().getBoundingClientRect().right
		);
	});
});
