import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { camA, camB, camC, cameraRow, cameras, expectSplit } from '../../../../test/layouts.ts';
import { queryTab } from '../../../../test/locators.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import type { LayoutNode } from '../../layout.ts';
import StackPanes from '../../../../test/fixtures/StackPanes.svelte';

const staleLayout: LayoutNode<PaneData> = {
	...cameraRow,
	first: { ...cameras, activeId: 'gone' }
};

function queryNote(label: string): Locator {
	return page.getByRole('textbox', { name: `Note for ${label}`, includeHidden: true });
}

function readRenderedNotes(): (string | null)[] {
	return page
		.getByRole('textbox', { includeHidden: true })
		.elements()
		.map((element) => element.getAttribute('aria-label'));
}

describe('stack rendering', () => {
	it('renders only the active pane of a stack with unmountWhenHidden', async () => {
		render(StackPanes, { unmountsHidden: true });

		await expect.element(queryNote('Camera A')).toBeInTheDocument();
		expect(readRenderedNotes()).toEqual(['Note for Camera A', 'Note for Solo']);
	});

	it('keeps inactive panes mounted and hidden by default', async () => {
		render(StackPanes);

		await expect.element(queryNote('Camera A')).toBeVisible();
		await expect.element(queryNote('Camera B')).not.toBeVisible();
		await expect.element(queryNote('Camera C')).not.toBeVisible();
		expect(readRenderedNotes()).toEqual([
			'Note for Camera A',
			'Note for Camera B',
			'Note for Camera C',
			'Note for Solo'
		]);
	});

	it('makes inactive panes inert and the active one interactive', async () => {
		render(StackPanes);

		await expect.element(page.getByStackPane('cam-a')).not.toHaveAttribute('inert');
		await expect.element(page.getByStackPane('cam-b')).toHaveAttribute('inert');
		await expect.element(page.getByStackPane('cam-c')).toHaveAttribute('inert');
	});

	it('keeps an inactive pane state across a tab switch', async () => {
		render(StackPanes);
		(queryNote('Camera B').element() as HTMLInputElement).value = 'kept';

		await userEvent.click(queryTab('Camera B'));

		await expect.element(queryNote('Camera B')).toBeVisible();
		await expect.element(queryNote('Camera B')).toHaveValue('kept');
	});

	it('asks unmountWhenHidden nothing again when a split resizes', async () => {
		const unmountWhenHidden = vi.fn(() => false);
		const { component } = render(StackPanes, { unmountWhenHidden });
		await expect.element(queryNote('Camera A')).toBeVisible();
		page.getByRole('separator').first().element().focus();
		unmountWhenHidden.mockClear();

		await userEvent.keyboard('{ArrowRight}');

		await expect.poll(() => expectSplit(component.readLayout()).ratio).not.toBe(cameraRow.ratio);
		expect(unmountWhenHidden).not.toHaveBeenCalled();
	});

	it('mounts the newly active pane and unmounts the old one on selection with unmountWhenHidden', async () => {
		render(StackPanes, { unmountsHidden: true });

		await userEvent.click(queryTab('Camera B'));

		await expect.poll(readRenderedNotes).toEqual(['Note for Camera B', 'Note for Solo']);
	});
});

describe('Panes.TabList', () => {
	it('renders nothing in a pane that is not stacked', async () => {
		render(StackPanes, { unmountsHidden: true });

		await expect.element(page.getByPane('solo')).toBeInTheDocument();
		await expect.element(page.getByPane('solo').getByRole('tablist')).not.toBeInTheDocument();
		await expect.element(page.getByPane('solo').getByRole('tab')).not.toBeInTheDocument();
		expect(page.getByRole('tablist').elements()).toHaveLength(1);
		expect(page.getByLabelText('Cameras').elements()).toHaveLength(1);
	});

	it('renders a tab per pane in order inside a named tablist', async () => {
		render(StackPanes);

		await expect.element(page.getByRole('tablist', { name: 'Cameras' })).toBeInTheDocument();
		const tabs = page.getByRole('tab').elements();
		expect(tabs.map((element) => element.textContent?.trim())).toEqual([
			'Camera A',
			'Camera B',
			'Camera C'
		]);
	});

	it('marks only the active tab selected', async () => {
		render(StackPanes);

		await expect.element(queryTab('Camera A')).toBeInTheDocument();
		const tabs = page.getByRole('tab').elements();
		expect(tabs.map((element) => element.getAttribute('aria-selected'))).toEqual([
			'true',
			'false',
			'false'
		]);
	});

	it('gives only the active tab a tab stop', async () => {
		render(StackPanes);

		await expect.element(queryTab('Camera A')).toBeInTheDocument();
		const tabs = page.getByRole('tab').elements();
		expect(tabs.map((element) => element.tabIndex)).toEqual([0, -1, -1]);
	});

	it('moves the tab stop to the tab that a click selects', async () => {
		render(StackPanes);

		await userEvent.click(queryTab('Camera C'));

		await expect.element(queryTab('Camera C')).toHaveAttribute('tabindex', '0');
		await expect.element(queryTab('Camera A')).toHaveAttribute('tabindex', '-1');
		await expect.element(queryTab('Camera B')).toHaveAttribute('tabindex', '-1');
	});

	it('has no tabpanel and no aria-controls without a PaneBody', async () => {
		render(StackPanes);

		await expect.element(queryTab('Camera A')).toBeInTheDocument();
		await expect.element(page.getByRole('tabpanel')).not.toBeInTheDocument();
		await expect.element(queryTab('Camera A')).not.toHaveAttribute('aria-controls');
		await expect.element(queryTab('Camera B')).not.toHaveAttribute('aria-controls');
		await expect.element(queryTab('Camera C')).not.toHaveAttribute('aria-controls');
	});

	it('labels the PaneBody by the active tab and points only that tab at it with unmountWhenHidden', async () => {
		render(StackPanes, { hasPaneBody: true, unmountsHidden: true });

		const panel = page.getByRole('tabpanel');
		await expect.element(panel).toHaveAccessibleName('Camera A');
		expect(page.getByRole('tabpanel').elements()).toHaveLength(1);
		await expect.element(queryTab('Camera A')).toHaveAttribute('aria-controls', panel.element().id);
		await expect.element(queryTab('Camera B')).not.toHaveAttribute('aria-controls');
		await expect.element(queryTab('Camera C')).not.toHaveAttribute('aria-controls');
	});

	it('labels the new panel by the new active tab after a switch', async () => {
		render(StackPanes, { hasPaneBody: true });

		await userEvent.click(queryTab('Camera B'));

		const panel = page.getByRole('tabpanel');
		await expect.element(panel).toHaveAccessibleName('Camera B');
		await expect.element(queryTab('Camera B')).toHaveAttribute('aria-controls', panel.element().id);
		expect(page.getByRole('tabpanel').elements()).toHaveLength(1);
	});

	it('renders a PaneBody in an unstacked pane without a role', async () => {
		render(StackPanes, { hasPaneBody: true });

		await expect.element(page.getByRole('tabpanel')).toHaveAccessibleName('Camera A');
		await expect.element(page.getByPaneBody('solo')).not.toHaveAttribute('role');
		await expect.element(page.getByPaneBody('solo')).not.toHaveAttribute('aria-labelledby');
	});

	it('renders a PaneBody without a role when no TabList is mounted in the pane', async () => {
		render(StackPanes, { hasPaneBody: true, hasTabList: false });

		await expect.element(queryNote('Camera A')).toBeInTheDocument();
		await expect.element(page.getByRole('tabpanel')).not.toBeInTheDocument();
		await expect.element(page.getByPaneBody('cam-a')).not.toHaveAttribute('role');
	});

	it('resolves every tab aria-controls to a panel', async () => {
		render(StackPanes, { hasPaneBody: true });

		await expect.element(queryTab('Camera C')).toHaveAttribute('aria-controls');
		const controlled = page
			.getByRole('tab')
			.elements()
			.map((element) => element.getAttribute('aria-controls'));
		const panelIds = page
			.getByRole('tabpanel', { includeHidden: true })
			.elements()
			.map((element) => element.id);
		expect(controlled).toHaveLength(3);
		expect(panelIds).toEqual(controlled);
	});

	it('selects a tab on click through the layout binding', async () => {
		const { component } = render(StackPanes);

		await userEvent.click(queryTab('Camera C'));

		await expect.element(queryTab('Camera C')).toHaveAttribute('aria-selected', 'true');
		await expect.element(queryTab('Camera A')).toHaveAttribute('aria-selected', 'false');
		expect(component.readLayout()).toMatchObject({
			first: { panes: [camA, camB, camC], activeId: 'cam-c' }
		});
	});

	it('moves to the next tab on ArrowRight with automatic activation', async () => {
		const { component } = render(StackPanes);
		queryTab('Camera A').element().focus();

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(queryTab('Camera B')).toHaveAttribute('aria-selected', 'true');
		await expect.element(queryTab('Camera B')).toHaveFocus();
		expect(component.readLayout()).toMatchObject({ first: { activeId: 'cam-b' } });
	});

	it('wraps from the first tab to the last on ArrowLeft', async () => {
		const { component } = render(StackPanes);
		queryTab('Camera A').element().focus();

		await userEvent.keyboard('{ArrowLeft}');

		await expect.element(queryTab('Camera C')).toHaveFocus();
		expect(component.readLayout()).toMatchObject({ first: { activeId: 'cam-c' } });
	});

	it('wraps from the last tab to the first on ArrowRight', async () => {
		const { component } = render(StackPanes);
		queryTab('Camera C').element().focus();

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(queryTab('Camera A')).toHaveFocus();
		expect(component.readLayout()).toMatchObject({ first: { activeId: 'cam-a' } });
	});

	it('moves to the last tab on End', async () => {
		const { component } = render(StackPanes);
		queryTab('Camera A').element().focus();

		await userEvent.keyboard('{End}');

		await expect.element(queryTab('Camera C')).toHaveFocus();
		expect(component.readLayout()).toMatchObject({ first: { activeId: 'cam-c' } });
	});

	it('moves to the first tab on Home', async () => {
		const { component } = render(StackPanes);
		queryTab('Camera C').element().focus();

		await userEvent.keyboard('{Home}');

		await expect.element(queryTab('Camera A')).toHaveFocus();
		expect(component.readLayout()).toMatchObject({ first: { activeId: 'cam-a' } });
	});

	it('ignores an arrow pressed with Ctrl', async () => {
		const received: (LayoutNode<PaneData> | undefined)[] = [];
		render(StackPanes, { received });
		queryTab('Camera A').element().focus();

		await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');

		await expect.element(queryTab('Camera A')).toHaveFocus();
		expect(received).toEqual([]);
	});

	it('lands focus on the new active tab after a click selection', async () => {
		render(StackPanes);

		await userEvent.click(queryTab('Camera B'));

		await expect.element(queryTab('Camera B')).toHaveFocus();
	});

	it('leaves layout and focus unchanged when the binding vetoes a selection', async () => {
		const received: (LayoutNode<PaneData> | undefined)[] = [];
		const { component } = render(StackPanes, { isAccepting: false, received });
		queryTab('Camera A').element().focus();

		await userEvent.keyboard('{ArrowRight}');

		await expect.poll(() => received.length).toBe(1);
		expect(component.readLayout()).toEqual(cameraRow);
		await expect.element(queryTab('Camera A')).toHaveAttribute('aria-selected', 'true');
		await expect.element(queryTab('Camera A')).toHaveFocus();
	});

	it('renders the tab snippet in place of the label', async () => {
		render(StackPanes, { hasCustomTab: true });

		await expect.element(queryTab('Tab Camera B')).toBeInTheDocument();
		expect(
			page
				.getByRole('tab')
				.elements()
				.map((element) => element.textContent?.trim())
		).toEqual(['Tab Camera A', 'Tab Camera B', 'Tab Camera C']);
	});
});

describe('a stack whose activeId names none of its panes', () => {
	it('shows the first pane', async () => {
		render(StackPanes, { initialLayout: staleLayout, unmountsHidden: true });

		await expect.element(queryNote('Camera A')).toBeInTheDocument();
		expect(readRenderedNotes()).toEqual(['Note for Camera A', 'Note for Solo']);
	});

	it('selects the first tab', async () => {
		render(StackPanes, { initialLayout: staleLayout });

		await expect.element(queryTab('Camera A')).toHaveAttribute('aria-selected', 'true');
		await expect.element(queryTab('Camera B')).toHaveAttribute('aria-selected', 'false');
	});
});
