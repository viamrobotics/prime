import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { cdp, commands, page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { measureBox } from '../../../../test/geometry.ts';
import {
	camera2Pane,
	cameraPane,
	ids,
	layoutRoot,
	sensorPane,
	timeSeriesPane
} from '../../../../test/layouts.ts';
import {
	queryButton,
	queryDestination,
	queryDestinations,
	queryMoveTrigger
} from '../../../../test/locators.ts';
import {
	readAnnouncement,
	readPressedStates,
	recordDefaultPrevented,
	startMoveOnFirstDestination,
	startMoveWithClick,
	startMoveWithKeyboard
} from '../../../../test/move-mode.ts';
import BoundPanes from '../../../../test/fixtures/BoundPanes.svelte';
import ControlledPanes from '../../../../test/fixtures/ControlledPanes.svelte';
import ExternalChangePanes from '../../../../test/fixtures/ExternalChangePanes.svelte';
import { withoutMoveBefore } from '../../../../test/without-move-before.ts';
import PanePartsPanes from '../../../../test/fixtures/PanePartsPanes.svelte';
import SinglePanePanes from '../../../../test/fixtures/SinglePanePanes.svelte';
import type { LayoutNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import type { Point } from '../../../../test/input-commands.ts';

const DESTINATION_COUNT = 3;
const ENTER_KEY_CODE = 13;
const TIME_SERIES = 'Move Camera to Time series';
const SENSOR_STAT = 'Move Camera to Sensor stat';
const CAMERA_2 = 'Move Camera to Camera 2';
const STARTED_CAMERA =
	'Moving Camera. Choose a destination with the pointer or arrow keys, or press Escape. The arrow keys move between sides and panes, Tab moves between destinations, Enter places the pane, and Escape cancels.';
const RIGHT = { x: '90%', y: '50%' } as const;
const LINK = 'rgb(0, 102, 204)';

const lowerSplit = {
	type: 'split',
	id: ids.lowerSplit,
	direction: 'column',
	ratio: 0.5,
	first: sensorPane,
	second: camera2Pane
};

const cameraRightOfTimeSeries = {
	type: 'split',
	id: ids.innerSplit,
	direction: 'row',
	ratio: 0.6,
	first: {
		type: 'split',
		id: expect.any(String),
		direction: 'row',
		ratio: 0.5,
		first: timeSeriesPane,
		second: cameraPane
	},
	second: lowerSplit
};

const cameraSwappedWithTimeSeries = {
	type: 'split',
	id: ids.rootSplit,
	direction: 'column',
	ratio: 0.3,
	first: timeSeriesPane,
	second: {
		type: 'split',
		id: ids.innerSplit,
		direction: 'row',
		ratio: 0.6,
		first: cameraPane,
		second: lowerSplit
	}
};

type Received = (LayoutNode<PaneData> | undefined)[];

function queryMenuItem(): Locator {
	return page.getByRole('menuitem', { name: 'Move Camera', exact: true });
}

function readTabStops(group: Locator): (string | null)[] {
	return group
		.getByRole('button')
		.elements()
		.filter((button) => button.tabIndex === 0)
		.map((button) => button.getAttribute('aria-label'));
}

async function clickAt(target: Locator, at: Point): Promise<void> {
	await commands.mouseMove(target.selector, at);
	await commands.mouseDown();
	await commands.mouseUp();
}

function pressRepeatingEnter(): Promise<unknown> {
	return cdp().send('Input.dispatchKeyEvent', {
		type: 'keyDown',
		key: 'Enter',
		code: 'Enter',
		windowsVirtualKeyCode: ENTER_KEY_CODE,
		text: '\r',
		autoRepeat: true
	});
}

async function startAndSelectRightEdge(received: Received) {
	const { component } = render(ControlledPanes, { accept: true, received, handles: true });
	await startMoveWithKeyboard('Camera');
	await userEvent.keyboard('{ArrowDown}{ArrowRight}');
	await expect.element(queryButton('Place Camera right of Time series')).toHaveFocus();
	return component;
}

function renderRoleButton() {
	return render(PanePartsPanes, { variant: 'div-move', moveRole: 'button' });
}

function renderMenuItem() {
	return render(PanePartsPanes, { variant: 'div-move', moveRole: 'menuitem' });
}

async function startMoveFromMenu(): Promise<void> {
	await userEvent.click(page.getByRole('button', { name: 'Menu for Camera', exact: true }));
	await userEvent.click(queryMenuItem());
}

describe('Panes move mode: keyboard', () => {
	it('places the pane beside the destination, giving the layout an edge drop makes', async () => {
		const { component } = render(BoundPanes, { handles: true });
		await startMoveOnFirstDestination();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(queryButton('Place Camera right of Time series')).toHaveFocus();

		await userEvent.keyboard('{Enter}');

		await expect.poll(() => component.readLayout()).toEqual(cameraRightOfTimeSeries);
	});

	it('swaps the pane with the destination that Tab focuses first', async () => {
		const received: Received = [];
		render(ControlledPanes, { accept: true, received, handles: true });
		await startMoveOnFirstDestination();

		await userEvent.keyboard('{Enter}');

		await expect.poll(() => received.at(-1)).toEqual(cameraSwappedWithTimeSeries);
	});

	it('enters move mode with Space', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard(' ');

		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');
	});

	it('gives each destination one tab stop, visited in layout order after the moving pane handle', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithKeyboard('Camera');

		await userEvent.keyboard('{Tab}');
		await expect.element(queryMoveTrigger('Camera'), { message: 'first stop' }).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect
			.element(queryButton('Swap Camera with Time series'), { message: 'second stop' })
			.toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect
			.element(queryButton('Swap Camera with Sensor stat'), { message: 'third stop' })
			.toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await expect
			.element(queryButton('Swap Camera with Camera 2'), { message: 'fourth stop' })
			.toHaveFocus();

		expect(
			[TIME_SERIES, SENSOR_STAT, CAMERA_2].map((name) => readTabStops(queryDestination(name)))
		).toEqual([
			['Swap Camera with Time series'],
			['Swap Camera with Sensor stat'],
			['Swap Camera with Camera 2']
		]);
	});

	it('moves back from the first destination to the moving pane handle with Shift+Tab', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(queryMoveTrigger('Camera')).toHaveFocus();
	});

	it('returns focus to the moved pane handle after placing', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();

		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.element(queryMoveTrigger('Camera')).toHaveFocus();
	});

	it('leaves an arrow inside a text field of the moving pane to the field', async () => {
		render(PanePartsPanes, { variant: 'header' });
		await startMoveWithKeyboard('Camera');
		page.getByRole('textbox', { name: 'Note for Camera', exact: true }).element().focus();
		const prevented = recordDefaultPrevented();

		await userEvent.keyboard('{ArrowLeft}');

		expect(prevented).toEqual([false]);
	});
});

describe('Panes move mode: pointer only', () => {
	it('places the pane beside the destination with a click on its right side', async () => {
		const { component } = render(BoundPanes, { handles: true });
		await startMoveWithClick();

		await clickAt(queryDestination(TIME_SERIES), RIGHT);

		await expect.poll(() => component.readLayout()).toEqual(cameraRightOfTimeSeries);
	});

	it('covers each destination pane', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect
			.poll(() =>
				[TIME_SERIES, SENSOR_STAT, CAMERA_2].map((name) => measureBox(queryDestination(name)))
			)
			.toEqual(
				[ids.mytimeseries, ids.mysensor, ids.mycam2].map((id) => measureBox(page.getByPane(id)))
			);
	});
});

describe('Panes move mode: canceling', () => {
	it('ends move mode when Escape follows an arrow selection', async () => {
		await startAndSelectRightEdge([]);

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readPressedStates()).toEqual(['false', 'false', 'false', 'false']);
	});

	it('focuses the trigger when Escape follows an arrow selection', async () => {
		await startAndSelectRightEdge([]);

		await userEvent.keyboard('{Escape}');

		await expect.element(queryMoveTrigger('Camera')).toHaveFocus();
	});

	it('leaves the layout unchanged and writes nothing when Escape follows an arrow selection', async () => {
		const received: Received = [];
		const component = await startAndSelectRightEdge(received);

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(received).toEqual([]);
		expect(component.readLayout()).toBe(layoutRoot);
	});

	it('does nothing when Escape is pressed outside move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		queryMoveTrigger('Time series').element().focus();

		await userEvent.keyboard('{Escape}');

		await expect.element(queryMoveTrigger('Time series')).toHaveFocus();
		expect(readAnnouncement()).toBe('');
	});

	it('cancels when the pressed handle is clicked again', async () => {
		const received: Received = [];
		const { component } = render(ControlledPanes, { accept: true, received, handles: true });
		await startMoveWithClick();

		await userEvent.click(queryMoveTrigger('Camera'));

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readPressedStates()).toEqual(['false', 'false', 'false', 'false']);
		expect(received).toEqual([]);
		expect(component.readLayout()).toBe(layoutRoot);
	});
});

describe('Panes move mode: announcements', () => {
	it('renders an empty status region before any move', () => {
		render(ControlledPanes, { accept: true, handles: true });

		expect(readAnnouncement()).toBe('');
	});

	it('announces entering move mode, naming the keys', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.poll(readAnnouncement).toBe(STARTED_CAMERA);
	});

	it('announces a cancel', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		await userEvent.keyboard('{Escape}');

		await expect.poll(readAnnouncement).toBe('Move canceled.');
	});

	it('announces that a rejected placement did not move the pane', async () => {
		render(ControlledPanes, { accept: false, handles: true });
		await startMoveWithClick();

		await clickAt(queryDestination(TIME_SERIES), RIGHT);

		await expect.poll(readAnnouncement).toBe('Camera was not moved.');
	});

	it('names panes by id when paneLabel is not given', async () => {
		render(ControlledPanes, { accept: true, handles: true, labelPanes: false });

		await startMoveWithClick();

		await expect
			.poll(readAnnouncement)
			.toBe(
				'Moving mycam. Choose a destination with the pointer or arrow keys, or press Escape. The arrow keys move between sides and panes, Tab moves between destinations, Enter places the pane, and Escape cancels.'
			);
		await expect.element(queryButton('Swap mycam with mytimeseries')).toBeInTheDocument();
	});
});

describe('Panes move mode: state', () => {
	it('leaves every handle unpressed before move mode', () => {
		render(ControlledPanes, { accept: true, handles: true });

		expect(readPressedStates()).toEqual(['false', 'false', 'false', 'false']);
	});

	it('presses the moving handle alone in move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.poll(readPressedStates).toEqual(['true', 'false', 'false', 'false']);
	});

	it('releases the moving handle when the move is canceled', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');

		await userEvent.keyboard('{Escape}');

		await expect.poll(readPressedStates).toEqual(['false', 'false', 'false', 'false']);
	});

	it('leaves move mode when the view stops being reorderable', async () => {
		const { rerender } = render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect
			.poll(() => queryDestinations('Camera').elements(), { message: 'move mode is on' })
			.toHaveLength(DESTINATION_COUNT);

		await rerender({ reorderable: false });

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		await expect.poll(readPressedStates).toEqual(['false', 'false', 'false', 'false']);
	});

	it('keeps focus on the moved pane, not a handle that mounts after a move whose pane had no handle', async () => {
		const { rerender } = render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await rerender({ handles: false });
		await clickAt(queryDestination(TIME_SERIES), RIGHT);
		await expect.poll(readAnnouncement).toBe('Camera placed right of Time series.');

		await rerender({ handles: true });

		await expect.element(queryMoveTrigger('Camera')).toBeInTheDocument();
		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
	});

	it('enters no move mode when no other pane exists', async () => {
		render(SinglePanePanes);

		await userEvent.click(queryMoveTrigger('Only'));

		await expect.element(queryMoveTrigger('Only')).toHaveAttribute('aria-pressed', 'false');
		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
		expect(readAnnouncement()).toBe('');
	});

	it('leaves move mode when a drag starts from a handle', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect
			.poll(() => queryDestinations('Camera').elements(), { message: 'move mode is on' })
			.toHaveLength(DESTINATION_COUNT);
		onTestFinished(() => commands.mouseUp());
		await commands.mouseMove(queryMoveTrigger('Camera').selector);
		await commands.mouseDown();

		await commands.mouseMove(page.getByPane(ids.mytimeseries).selector);

		await expect.element(page.getByDraggingPanes()).toBeInTheDocument();
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		await expect.poll(readPressedStates).toEqual(['false', 'false', 'false', 'false']);
	});

	it('runs the consumer click handler of the trigger', async () => {
		const onclick = vi.fn();
		render(ControlledPanes, { accept: true, handles: true, handleProps: { onclick } });

		await startMoveWithClick();

		expect(onclick).toHaveBeenCalledTimes(1);
	});

	it('enters move mode from a trigger that has a consumer click handler', async () => {
		render(ControlledPanes, { accept: true, handles: true, handleProps: { onclick: vi.fn() } });

		await startMoveWithClick();

		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');
	});
});

describe('Panes move mode: the moving pane changes underneath the move', () => {
	it('keeps the move and focus on the moving pane when it relocates under the focus', async () => {
		const { component } = render(ExternalChangePanes);
		await startMoveWithKeyboard('Camera');
		const original = queryMoveTrigger('Camera').element();

		component.relocateCamera();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		expect(queryMoveTrigger('Camera').element(), 'the trigger remounted').toBe(original);
		await expect.element(page.getByMovingPane()).toHaveFocus();
	});

	it('keeps the move and focus on the moving pane when it relocates in a browser without moveBefore', async () => {
		withoutMoveBefore();
		const { component } = render(ExternalChangePanes);
		await startMoveWithKeyboard('Camera');

		component.relocateCamera();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		await expect.element(page.getByMovingPane()).toHaveFocus();
	});

	it('keeps the move and focuses the new trigger when the pane mounts again in a later update than the one that removed it', async () => {
		const { component } = render(ExternalChangePanes);
		await startMoveWithKeyboard('Camera');
		const original = queryMoveTrigger('Camera').element();

		void component.removeAndRestoreCamera();

		await expect
			.poll(() => original.isConnected, { message: 'the original trigger is still mounted' })
			.toBe(false);
		await expect.element(queryMoveTrigger('Camera')).toHaveFocus();
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('abandons the move when the moving pane leaves the layout under the focused trigger', async () => {
		const { component } = render(ExternalChangePanes);
		await startMoveWithKeyboard('Camera');

		component.removeCamera();

		await expect.element(page.getByRole('status')).toHaveTextContent('Move canceled.');
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
	});
});

describe('Panes.MoveTrigger: the default native button', () => {
	it('toggles move mode once when pressed with Enter', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithKeyboard('Camera');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');
	});

	it('ignores Enter repeating from the key that entered move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		queryMoveTrigger('Camera').element().focus();
		await userEvent.keyboard('{Enter>}');
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);

		await pressRepeatingEnter();
		await userEvent.keyboard('{/Enter}');

		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		expect(readAnnouncement()).toBe(STARTED_CAMERA);
		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
	});

	it('ignores Enter repeating from the key that canceled move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		queryMoveTrigger('Camera').element().focus();
		await userEvent.keyboard('{Enter>}');
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);

		await pressRepeatingEnter();
		await userEvent.keyboard('{/Enter}');

		expect(queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readAnnouncement()).toBe('Move canceled.');
	});
});

describe('Panes.MoveTrigger: a child with role="button" that is not a native button', () => {
	it('enters move mode on Enter', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard('{Enter}');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('ignores Enter repeating from the key that entered move mode', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();
		await userEvent.keyboard('{Enter>}');
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		queryMoveTrigger('Camera').element().focus();

		await pressRepeatingEnter();
		await userEvent.keyboard('{/Enter}');

		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('enters move mode on Space only when the key is released', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard('{Space>}');
		expect(queryDestinations('Camera').elements(), 'while Space is held').toHaveLength(0);

		await userEvent.keyboard('{/Space}');
		await expect
			.poll(() => queryDestinations('Camera').elements(), { message: 'after Space is released' })
			.toHaveLength(DESTINATION_COUNT);
	});

	it('cancels the Space keydown so the page does not scroll', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();
		const defaultPrevented = recordDefaultPrevented();

		await userEvent.keyboard(' ');

		expect(defaultPrevented, 'the keydown was not canceled').toEqual([true]);
	});

	it('reports aria-pressed false before move mode', async () => {
		renderRoleButton();

		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'false');
	});

	it('reports aria-pressed true in move mode', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard('{Enter}');

		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');
	});

	it('reports aria-pressed false after a cancel', async () => {
		renderRoleButton();
		queryMoveTrigger('Camera').element().focus();
		await userEvent.keyboard('{Enter}');
		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'true');

		await userEvent.keyboard('{Escape}');

		await expect.element(queryMoveTrigger('Camera')).toHaveAttribute('aria-pressed', 'false');
	});

	it('toggles move mode once when it is a link and Enter is pressed', async () => {
		render(PanePartsPanes, {
			variant: 'div-move',
			moveTag: 'a',
			moveRole: 'button'
		});
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard('{Enter}');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});
});

describe('Panes.MoveTrigger: a child with role="menuitem"', () => {
	it('enters move mode when clicked', async () => {
		renderMenuItem();

		await userEvent.click(queryMenuItem());

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('has no aria-pressed in move mode', async () => {
		renderMenuItem();
		await userEvent.click(queryMenuItem());
		await expect
			.poll(() => queryDestinations('Camera').elements(), { message: 'move mode is on' })
			.toHaveLength(DESTINATION_COUNT);

		await expect.element(queryMenuItem()).not.toHaveAttribute('aria-pressed');
	});

	it('leaves keyboard activation to the menu that dispatches its click', async () => {
		renderMenuItem();
		queryMenuItem().element().focus();

		await userEvent.keyboard('{Enter}');

		expect(queryDestinations('Camera').elements()).toHaveLength(0);
	});
});

describe('Panes.MoveTrigger: unmounted before move mode ended', () => {
	it('focuses the moved pane wrapper after a placement', async () => {
		render(PanePartsPanes, { variant: 'menu' });
		await startMoveFromMenu();
		await expect
			.element(queryMenuItem(), { message: 'the menu item unmounted' })
			.not.toBeInTheDocument();

		await clickAt(queryDestination(TIME_SERIES), RIGHT);

		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
	});

	it('focuses the moved pane wrapper after Escape', async () => {
		render(PanePartsPanes, { variant: 'menu' });
		await startMoveFromMenu();

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
	});

	it('shows an inset link-colored focus outline on the wrapper that takes the fallback focus', async () => {
		render(PanePartsPanes, { variant: 'menu' });
		await startMoveFromMenu();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();

		await expect.element(page.getByPane(ids.mycam)).toHaveStyle({
			outlineStyle: 'solid',
			outlineWidth: '2px',
			outlineOffset: '-2px',
			outlineColor: LINK
		});
	});

	it('gives the pane wrapper tabindex -1 so script can focus it', async () => {
		render(PanePartsPanes, { variant: 'menu' });

		await expect.element(page.getByPane(ids.mycam)).toHaveAttribute('tabindex', '-1');
	});
});
