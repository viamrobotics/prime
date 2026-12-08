import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';

import { queryMoveTrigger, queryTab } from '../../../../test/locators.ts';
import StackPanes from '../../../../test/fixtures/StackPanes.svelte';
import { HOLD_TO_DRAG_MS } from '../classify-press.ts';

afterEach(() => vi.useRealTimers());

describe('Panes pane state', () => {
	it('passes isStacked as true to a stacked pane', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPaneState('cam-a')).toHaveAttribute('data-is-stacked', 'true');
	});

	it('passes isStacked as false to an unstacked pane', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPaneState('solo')).toHaveAttribute('data-is-stacked', 'false');
	});

	it('passes isHidden as true to an inactive pane of a stack', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPaneState('cam-b')).toHaveAttribute('data-is-hidden', 'true');
	});

	it('passes isHidden as false to the shown pane of a stack', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPaneState('cam-a')).toHaveAttribute('data-is-hidden', 'false');
	});

	it('updates isHidden when the pane tab is shown', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await userEvent.click(queryTab('Camera B'));

		await expect.element(page.getByPaneState('cam-b')).toHaveAttribute('data-is-hidden', 'false');
	});

	it('marks the wrapper of a hidden pane with data-hidden', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPane('cam-b')).toHaveAttribute('data-hidden');
	});

	it('marks the wrapper of a stacked pane with data-stacked', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPane('cam-a')).toHaveAttribute('data-stacked');
	});

	it('leaves the wrapper of an unstacked pane without data-stacked', async () => {
		render(StackPanes, { props: { hasStateProbe: true } });

		await expect.element(page.getByPane('solo')).toBeInTheDocument();
		await expect.element(page.getByPane('solo')).not.toHaveAttribute('data-stacked');
	});

	it('updates isMoving when move mode starts on the pane', async () => {
		render(StackPanes, { props: { hasStateProbe: true, hasTriggers: true } });

		await queryMoveTrigger('Solo').click();

		await expect.element(page.getByPaneState('solo')).toHaveAttribute('data-is-moving', 'true');
	});

	it('updates isDragArmed when a held control arms the drag', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		render(StackPanes, { props: { hasStateProbe: true, hasTriggers: true } });
		await userEvent.hover(queryMoveTrigger('Solo'));
		onTestFinished(() => commands.mouseUp());

		await commands.mouseDown();
		vi.advanceTimersByTime(HOLD_TO_DRAG_MS);

		await expect.element(page.getByPaneState('solo')).toHaveAttribute('data-is-drag-armed', 'true');
	});
});
