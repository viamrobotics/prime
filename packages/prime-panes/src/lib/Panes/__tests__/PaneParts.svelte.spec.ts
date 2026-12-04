import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page } from 'vitest/browser';

import { ids, layoutRoot, stackIds } from '../../../../test/layouts.ts';
import { queryMoveTrigger } from '../../../../test/locators.ts';
import PanePartsPanes from '../../../../test/fixtures/PanePartsPanes.svelte';
import StackedBodyPanes from '../../../../test/fixtures/StackedBodyPanes.svelte';

const RIGHT = { x: '90%', y: '50%' } as const;

function formatWarning(label: string): string {
	return `Panes: a drag started in pane "${label}", which has no Panes.MoveTrigger. Dragging alone fails WCAG 2.5.7 (Dragging Movements), so render a Panes.MoveTrigger in the pane to move it without dragging. A Panes.MoveTrigger that mounts only on demand, such as inside a menu, still triggers this warning until it first mounts.`;
}

function queryCameraHeader() {
	return page.getByPaneHeader('Camera');
}

function queryCameraMenuItem() {
	return page.getByRole('menuitem', { name: 'Move Camera', exact: true });
}

function queryMenuButton() {
	return page.getByRole('button', { name: 'Menu for Camera', exact: true });
}

function queryTimeSeriesPane() {
	return page.getByPane(ids.mytimeseries);
}

function querySensorPane() {
	return page.getByPane(ids.mysensor);
}

function recordWarnings() {
	return vi.spyOn(console, 'warn').mockImplementation(() => undefined);
}

afterEach(() => vi.restoreAllMocks());

describe('Panes.MoveTrigger: dragging a pane that has none', () => {
	it('logs no warning before any drag', async () => {
		const warn = recordWarnings();

		render(PanePartsPanes, { props: { variant: 'drag-only' } });

		await expect.element(queryCameraHeader()).toBeInTheDocument();
		expect(warn).not.toHaveBeenCalled();
	});

	it('warns on the first drag, naming the pane label', async () => {
		const warn = recordWarnings();
		render(PanePartsPanes, { props: { variant: 'drag-only' } });

		await commands.mouseMove(queryCameraHeader().selector);
		await commands.mouseDown();
		await commands.mouseMove(queryTimeSeriesPane().selector, RIGHT);
		await commands.mouseUp();

		expect(warn).toHaveBeenCalledWith(formatWarning('Camera'));
	});

	it('does not warn again on a second drag from the same pane, even after it remounted', async () => {
		const warn = recordWarnings();
		render(PanePartsPanes, { props: { variant: 'drag-only' } });
		await commands.mouseMove(queryCameraHeader().selector);
		await commands.mouseDown();
		await commands.mouseMove(queryTimeSeriesPane().selector, RIGHT);
		await commands.mouseUp();
		expect(warn, 'the first drag').toHaveBeenCalledTimes(1);

		await commands.mouseMove(queryCameraHeader().selector);
		await commands.mouseDown();
		await commands.mouseMove(querySensorPane().selector, RIGHT);
		await commands.mouseUp();

		expect(warn, 'the second drag').toHaveBeenCalledTimes(1);
	});

	it('does not warn when the pane has a Panes.MoveTrigger', async () => {
		const warn = recordWarnings();
		const { component } = render(PanePartsPanes, { props: { variant: 'header' } });

		await commands.mouseMove(queryCameraHeader().selector, { x: 10, y: 10 });
		await commands.mouseDown();
		await commands.mouseMove(queryTimeSeriesPane().selector, RIGHT);
		await commands.mouseUp();

		expect(component.readLayout()).not.toEqual(layoutRoot);
		expect(warn).not.toHaveBeenCalled();
	});

	it('does not warn when the Panes.MoveTrigger mounted and unmounted before the drag', async () => {
		const warn = recordWarnings();
		const { component } = render(PanePartsPanes, { props: { variant: 'menu' } });
		await queryMenuButton().click();
		await expect.element(queryCameraMenuItem()).toBeInTheDocument();
		await queryMenuButton().click();
		await expect.element(queryCameraMenuItem()).not.toBeInTheDocument();

		await commands.mouseMove(queryCameraHeader().selector, { x: 10, y: 10 });
		await commands.mouseDown();
		await commands.mouseMove(queryTimeSeriesPane().selector, RIGHT);
		await commands.mouseUp();

		expect(component.readLayout()).not.toEqual(layoutRoot);
		expect(warn).not.toHaveBeenCalled();
	});
});

describe('Panes parts: a view that is not reorderable', () => {
	it('enters no move mode and reports no Panes.MoveTrigger as pressed when one is clicked', async () => {
		render(PanePartsPanes, { props: { variant: 'header', reorderable: false } });

		await queryMoveTrigger('Camera').click();

		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'false');
	});
});

describe('Panes.PaneBody: a consumer id', () => {
	it('keeps the id and the tabpanel role off a stacked pane with no Panes.TabList', async () => {
		render(StackedBodyPanes, { props: { hasTabList: false } });

		const body = page.getByPaneBody(stackIds.tabA2);
		await expect.element(body).toHaveAttribute('id', `body-${stackIds.tabA2}`);
		await expect.element(page.getByRole('tabpanel')).not.toBeInTheDocument();
	});

	it('replaces the id with the panel id in a stacked pane with a Panes.TabList', async () => {
		render(StackedBodyPanes, { props: { hasTabList: true } });

		const panel = page.getByPaneBody(stackIds.tabA2);
		await expect.element(panel).toHaveAttribute('role', 'tabpanel');
		expect(panel.element().id).not.toBe(`body-${stackIds.tabA2}`);
		await expect
			.element(page.getByRole('tab', { name: stackIds.tabA2 }))
			.toHaveAttribute('aria-controls', panel.element().id);
	});
});
