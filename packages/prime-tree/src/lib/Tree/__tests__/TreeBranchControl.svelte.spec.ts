import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import BasicTree from '../../../../test/fixtures/BasicTree.svelte';
import { queryControl } from '../../../../test/locators.ts';

describe('Tree.BranchControl', () => {
	it('states a collapsed branch on the focusable control', async () => {
		render(BasicTree);

		await expect.element(queryControl('Docs')).toHaveAttribute('aria-expanded', 'false');
	});

	it('states an expanded branch on the focusable control', async () => {
		render(BasicTree);

		await queryControl('Docs').click();

		await expect.element(queryControl('Docs')).toHaveAttribute('aria-expanded', 'true');
	});

	it('follows the keyboard when ArrowLeft collapses the branch', async () => {
		render(BasicTree, { initialExpanded: ['docs'] });
		(queryControl('Docs').element() as HTMLElement).focus();

		await userEvent.keyboard('{ArrowLeft}');

		await expect.element(queryControl('Docs')).toHaveAttribute('aria-expanded', 'false');
	});
});
