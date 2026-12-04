import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import BoundTree from '../../../../test/fixtures/BoundTree.svelte';
import ControlledTree from '../../../../test/fixtures/ControlledTree.svelte';
import UnboundTree from '../../../../test/fixtures/UnboundTree.svelte';
import { queryItem } from '../../../../test/locators.ts';

function queryAttempts() {
	return page.getByTestId('attempts');
}

describe('Tree binding', () => {
	it('expands a branch when expanded is assigned from outside', async () => {
		render(BoundTree);

		await page.getByRole('button', { name: 'Expand Docs' }).click();

		await expect.element(queryItem('Docs')).toHaveAttribute('aria-expanded', 'true');
		await expect.element(queryItem('Readme')).toBeVisible();
	});

	it('marks a row selected when selected is assigned from outside', async () => {
		render(BoundTree);

		await page.getByRole('button', { name: 'Select Notes' }).click();

		await expect.element(queryItem('Notes')).toHaveAttribute('aria-selected', 'true');
	});

	it('writes a user expansion back to the bound array', async () => {
		const screen = render(BoundTree);

		await queryItem('Docs').getByText('Docs').click();

		await expect.poll(() => screen.component.readExpanded()).toEqual(['docs']);
	});

	it('writes expansion and selection to bindings that start undefined', async () => {
		const screen = render(UnboundTree);

		await queryItem('Docs').getByText('Docs').click();

		await expect.poll(() => screen.component.readExpanded()).toEqual(['docs']);
		await expect.poll(() => screen.component.readSelected()).toEqual(['docs']);
	});

	it('leaves a branch collapsed when the function binding refuses the expansion', async () => {
		render(ControlledTree, { allowExpand: false });

		await queryItem('Docs').getByText('>').first().click();

		await expect.element(queryAttempts()).toHaveTextContent('1');
		await expect.element(queryItem('Docs')).toHaveAttribute('aria-expanded', 'false');
	});

	it('leaves a row unselected when the function binding refuses the selection', async () => {
		render(ControlledTree, { allowSelect: false });

		await queryItem('Notes').click();

		await expect.element(queryAttempts()).toHaveTextContent('1');
		await expect.element(queryItem('Notes')).toHaveAttribute('aria-selected', 'false');
	});

	it('expands a branch when the function binding accepts the expansion', async () => {
		render(ControlledTree, { allowExpand: true });

		await queryItem('Docs').getByText('Docs').click();

		await expect.element(queryItem('Docs')).toHaveAttribute('aria-expanded', 'true');
	});
});
