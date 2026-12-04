import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { measureBox } from '../../../../test/geometry.ts';
import { setReducedMotion } from '../../../../test/motion.ts';
import { ids, layoutRoot } from '../../../../test/layouts.ts';
import {
	queryButton,
	queryDestination,
	queryDestinations,
	queryMoveTrigger
} from '../../../../test/locators.ts';
import {
	readAnnouncement,
	readLabels,
	readPressedStates,
	startMoveOnFirstDestination,
	startMoveWithClick,
	startMoveWithKeyboard
} from '../../../../test/move-mode.ts';
import { computeDropRegion } from '../../drop-region.ts';
import BoundPanes from '../../../../test/fixtures/BoundPanes.svelte';
import ControlledPanes from '../../../../test/fixtures/ControlledPanes.svelte';
import StackPanes from '../../../../test/fixtures/StackPanes.svelte';
import type { LayoutNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import type { Point } from '../../../../test/input-commands.ts';

const DESTINATION_COUNT = 3;
const MIN_HIT_AREA_PX = 24;
const INFO_DARK = 'rgb(46, 103, 211)';
const LINK = 'rgb(0, 102, 204)';
const GRAY_8 = 'rgb(78, 79, 82)';
const UNSELECTED_BAR = { backgroundColor: GRAY_8, opacity: '0.7' } as const;
const SELECTED_BAR = { backgroundColor: INFO_DARK, opacity: '1' } as const;
const SHOWN_MARKS = ['1', '1', '1', '1'];
const HIDDEN_MARKS = ['0', '0', '0', '0'];
const QUIET_MARKS = [...HIDDEN_MARKS, ...HIDDEN_MARKS, ...HIDDEN_MARKS];
const TIME_SERIES_MARKS = [...SHOWN_MARKS, ...HIDDEN_MARKS, ...HIDDEN_MARKS];
const SENSOR_STAT_MARKS = [...HIDDEN_MARKS, ...SHOWN_MARKS, ...HIDDEN_MARKS];
const CAMERA_2_MARKS = [...HIDDEN_MARKS, ...HIDDEN_MARKS, ...SHOWN_MARKS];
const TIME_SERIES = 'Move Camera to Time series';
const SENSOR_STAT = 'Move Camera to Sensor stat';
const CAMERA_2 = 'Move Camera to Camera 2';
const STARTED_CAMERA =
	'Moving Camera. Choose a destination with the pointer or arrow keys, or press Escape. The arrow keys move between sides and panes, Tab moves between destinations, Enter places the pane, and Escape cancels.';
const LEFT = { x: '10%', y: '50%' } as const;
const RIGHT = { x: '90%', y: '50%' } as const;
const TOP = { x: '50%', y: '10%' } as const;
const CENTER = { x: '50%', y: '50%' } as const;
const LOWER_LEFT_OF_CONTROL = { x: '5%', y: '95%' } as const;
const EDGE_MARKS = [
	{ region: 'left', name: 'Place Camera left of Time series' },
	{ region: 'right', name: 'Place Camera right of Time series' },
	{ region: 'top', name: 'Place Camera above Time series' },
	{ region: 'bottom', name: 'Place Camera below Time series' }
] as const;

const cameraRightOfTimeSeries = {
	id: ids.innerSplit,
	first: { first: { id: ids.mytimeseries }, second: { id: ids.mycam } }
};

const STACK_MARK = 'Stack Solo with Camera A at position 4 of 4';
const TOP_MARK = 'Place Solo above Camera A';
const LEFT_MARK = 'Place Solo left of Camera A';
const MARK_NAMES = [
	STACK_MARK,
	LEFT_MARK,
	'Place Solo right of Camera A',
	TOP_MARK,
	'Place Solo below Camera A'
];

function queryTimeSeriesDestination(): Locator {
	return queryDestination(TIME_SERIES);
}

function querySensorStatDestination(): Locator {
	return queryDestination(SENSOR_STAT);
}

function queryTimeSeriesPreview(): Locator {
	return queryTimeSeriesDestination().getByMovePreview();
}

function queryOutsideButton(): Locator {
	return page.getByRole('button', { name: 'Set root to 70%' });
}

function queryDropRegion(): Locator {
	return page.getByPane('cam-a').getByTabListDropRegion();
}

function measureCenter(locator: Locator): Point {
	const { left, top, width, height } = measureBox(locator);
	return { x: Math.round(left + width / 2), y: Math.round(top + height / 2) };
}

function readEngagedNames(): (string | null)[] {
	return readLabels(queryDestinations('Camera').filter({ has: page.getByMovePreview() }));
}

function readMarkOpacities(): string[] {
	return page
		.getByRole('button', { name: /^Place / })
		.elements()
		.map((button) => getComputedStyle(button).opacity);
}

function readInertStates(): boolean[] {
	return [ids.mycam, ids.mytimeseries, ids.mysensor, ids.mycam2].map((id) =>
		page.getByPane(id).element().hasAttribute('inert')
	);
}

function readParts(name: string): HTMLElement[] {
	return [...queryButton(name).element().children] as HTMLElement[];
}

function readTabStops(group: Locator): (string | null)[] {
	return group
		.getByRole('button')
		.elements()
		.filter((button) => button.tabIndex === 0)
		.map((button) => button.getAttribute('aria-label'));
}

function isOverlapping(first: Locator, second: Locator): boolean {
	const one = measureBox(first);
	const other = measureBox(second);
	return (
		one.left < other.right &&
		other.left < one.right &&
		one.top < other.bottom &&
		other.top < one.bottom
	);
}

function findTouchingMarks(): string[][] {
	return MARK_NAMES.flatMap((name, index) =>
		MARK_NAMES.slice(index + 1)
			.filter((other) => isOverlapping(queryButton(name), queryButton(other)))
			.map((other) => [name, other])
	);
}

async function tapAt(group: Locator, at: Point): Promise<void> {
	await commands.touchStart(group.selector, at);
	await commands.touchEnd();
}

async function renderEngaged(): Promise<void> {
	render(ControlledPanes, { accept: true, handles: true });
	await startMoveOnFirstDestination();
	await expect.element(queryTimeSeriesPreview()).toBeInTheDocument();
}

async function renderEngagedStack(props: { dropRegion?: 'strip' | 'left' } = {}): Promise<void> {
	render(StackPanes, { hasTriggers: true, ...props });
	await startMoveWithKeyboard('Solo');
	await userEvent.keyboard('{ArrowLeft}');
	await expect.element(queryButton('Place Solo right of Camera A')).toHaveFocus();
}

async function renderMoving() {
	const view = render(BoundPanes, { handles: true });
	await startMoveWithClick();
	return view;
}

describe('Panes move mode: marking the moving pane', () => {
	it('sets no data-move-mode on the root before a move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
	});

	it('sets data-move-mode on the root while a pane is moving', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.element(page.getByPanesInMoveMode()).toBeInTheDocument();
	});

	it('clears data-move-mode from the root when the move is canceled', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(page.getByPanesInMoveMode()).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
	});

	it('sets data-moving on the moving pane wrapper alone', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect
			.poll(() => page.getByMovingPane().elements())
			.toEqual([page.getByPane(ids.mycam).element()]);
	});

	it('clears data-moving when the move is canceled', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(page.getByPane(ids.mycam)).toHaveAttribute('data-moving');

		await userEvent.keyboard('{Escape}');

		await expect.poll(() => page.getByMovingPane().elements()).toHaveLength(0);
	});

	it('tells the moving pane what to do', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		expect(page.getByMovingNotice().elements(), 'before move mode').toHaveLength(0);

		await startMoveWithClick();

		await expect
			.element(page.getByMovingNotice())
			.toHaveTextContent(
				/^Moving Camera\. Choose a destination with the pointer or arrow keys, or press Escape\.$/
			);
	});

	it('removes the notice when move mode ends', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(page.getByMovingNotice()).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByMovingNotice()).not.toBeInTheDocument();
	});

	it('outlines the moving pane wrapper inside its edge in the link color after a mouse click starts the move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.element(page.getByPane(ids.mycam)).toHaveStyle({
			outlineStyle: 'solid',
			outlineWidth: '2px',
			outlineOffset: '-2px',
			outlineColor: LINK
		});
	});

	it('leaves the moving pane without an outline once focus leaves it', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect
			.element(page.getByPane(ids.mycam), { message: 'while focused' })
			.toHaveStyle({ outlineStyle: 'solid' });

		queryButton('Swap Camera with Time series').element().focus();

		await expect.element(page.getByPane(ids.mycam)).toHaveStyle({ outlineStyle: 'none' });
	});

	it('paints the wash beneath the notice', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.element(page.getByMovingWash()).toHaveStyle({ zIndex: '30' });
		await expect.element(page.getByMovingNotice()).toHaveStyle({ zIndex: '30' });
		expect(
			page.getByMovingWash().element().compareDocumentPosition(page.getByMovingNotice().element())
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('insets the wash by the outline width while the moving pane has focus', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		const pane = measureBox(page.getByPane(ids.mycam));
		await expect
			.poll(() => measureBox(page.getByMovingWash()))
			.toMatchObject({
				left: pane.left + 2,
				top: pane.top + 2,
				width: pane.width - 4,
				height: pane.height - 4
			});
	});

	it('covers the whole moving pane with the wash once focus leaves it', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();

		queryButton('Swap Camera with Time series').element().focus();

		const pane = measureBox(page.getByPane(ids.mycam));
		await expect
			.poll(() => measureBox(page.getByMovingWash()))
			.toMatchObject({
				left: pane.left,
				top: pane.top,
				width: pane.width,
				height: pane.height
			});
	});
});

describe('Panes move mode: quiet until engaged', () => {
	it('shows no edge bars and no preview on any destination after a mouse click starts the move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		expect(page.getByMovePreview().elements()).toHaveLength(0);
		expect(readMarkOpacities()).toEqual(QUIET_MARKS);
	});

	it('exposes the four edge buttons by role and name on a destination that is not engaged', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		expect(EDGE_MARKS.map(({ name }) => queryButton(name).elements().length)).toEqual([1, 1, 1, 1]);
	});

	it('shows the preview when any key is pressed on a destination that took focus after a mouse start', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		queryButton('Swap Camera with Time series').element().focus();
		expect(readEngagedNames(), 'before the key').toEqual([]);

		await userEvent.keyboard('{Shift}');

		await expect.poll(readEngagedNames).toEqual([TIME_SERIES]);
		expect(readMarkOpacities()).toEqual(TIME_SERIES_MARKS);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'center');
	});

	it('moves focus to the moving pane wrapper when a mouse click started the move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
	});

	it('selects no destination when Enter on the trigger starts the move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithKeyboard('Camera');

		expect(readEngagedNames()).toEqual([]);
		expect(readMarkOpacities()).toEqual(QUIET_MARKS);
	});

	it('previews the swap on the first destination when Tab reaches it after the trigger started the move', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveOnFirstDestination();

		await expect.poll(readEngagedNames).toEqual([TIME_SERIES]);
		expect(readMarkOpacities()).toEqual(TIME_SERIES_MARKS);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'center');
	});

	it('engages only the destination under the pointer', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		await userEvent.hover(querySensorStatDestination());

		await expect.poll(readEngagedNames).toEqual([SENSOR_STAT]);
		expect(readMarkOpacities()).toEqual(SENSOR_STAT_MARKS);
	});

	it('goes quiet again when the pointer leaves an unfocused destination', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await userEvent.hover(querySensorStatDestination());
		await expect.poll(readEngagedNames).toEqual([SENSOR_STAT]);

		await userEvent.hover(queryMoveTrigger('Camera'));

		await expect.poll(readEngagedNames).toEqual([]);
		expect(readMarkOpacities()).toEqual(QUIET_MARKS);
	});

	it('engages only the destination that Tab reaches', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}');

		await expect.element(queryButton('Swap Camera with Camera 2')).toHaveFocus();
		await expect.poll(readEngagedNames).toEqual([CAMERA_2]);
		expect(readMarkOpacities()).toEqual(CAMERA_2_MARKS);
	});

	it('hides the preview from assistive technology', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();
		await expect.element(queryTimeSeriesPreview()).toBeInTheDocument();

		const hiddenAncestor = queryTimeSeriesPreview().element().closest('[aria-hidden]');

		expect(hiddenAncestor?.getAttribute('aria-hidden')).toBe('true');
	});
});

describe('Panes move mode: edge bars', () => {
	it('puts each bar inside the region it hints at', async () => {
		await renderEngaged();
		const pane = measureBox(queryTimeSeriesDestination());

		const regionsOfBars = EDGE_MARKS.map(({ region }) => {
			const bar = measureBox(queryTimeSeriesDestination().getByMoveBar(region));
			return computeDropRegion(bar.left + bar.width / 2, bar.top + bar.height / 2, pane);
		});

		expect(regionsOfBars).toEqual(['left', 'right', 'top', 'bottom']);
	});

	it.each([
		{ region: 'left', start: 'top', size: 'height' },
		{ region: 'right', start: 'top', size: 'height' },
		{ region: 'top', start: 'left', size: 'width' },
		{ region: 'bottom', start: 'left', size: 'width' }
	] as const)('centers the $region bar along its edge', async ({ region, start, size }) => {
		await renderEngaged();

		const bar = measureBox(queryTimeSeriesDestination().getByMoveBar(region));
		const pane = measureBox(queryTimeSeriesDestination());

		expect(bar[start] + bar[size] / 2).toBeCloseTo(pane[start] + pane[size] / 2, 0);
	});

	it.each([
		{ region: 'left', longSide: 'height', shortSide: 'width' },
		{ region: 'right', longSide: 'height', shortSide: 'width' },
		{ region: 'top', longSide: 'width', shortSide: 'height' },
		{ region: 'bottom', longSide: 'width', shortSide: 'height' }
	] as const)(
		'runs the $region bar parallel to its edge',
		async ({ region, longSide, shortSide }) => {
			await renderEngaged();

			const bar = measureBox(queryTimeSeriesDestination().getByMoveBar(region));

			expect(bar[longSide]).toBeGreaterThan(bar[shortSide]);
		}
	);

	it('draws the unselected bars in gray-8 at 70% opacity', async () => {
		await renderEngaged();

		await Promise.all(
			EDGE_MARKS.map(({ region }) =>
				expect
					.element(queryTimeSeriesDestination().getByMoveBar(region))
					.toHaveStyle(UNSELECTED_BAR)
			)
		);
	});

	it('draws a 2px link-colored outline outside a focused edge button', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithKeyboard('Camera');

		await userEvent.keyboard('{ArrowDown}');

		const focused = queryButton('Place Camera above Time series');
		await expect.element(focused).toHaveFocus();
		await expect.element(focused).toHaveStyle({
			outlineStyle: 'solid',
			outlineWidth: '2px',
			outlineOffset: '2px',
			outlineColor: LINK
		});
	});

	it('draws the selected bar in solid info-dark and no other bar', async () => {
		await renderEngaged();

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(queryTimeSeriesDestination().getByMoveBar('right'))
			.toHaveStyle(SELECTED_BAR);
		await Promise.all(
			EDGE_MARKS.filter(({ region }) => region !== 'right').map(({ region }) =>
				expect
					.element(queryTimeSeriesDestination().getByMoveBar(region))
					.toHaveStyle(UNSELECTED_BAR)
			)
		);
	});

	it.each(EDGE_MARKS)(
		'gives the $region edge button a hit area of at least 24 by 24 pixels',
		async ({ name }) => {
			await renderEngaged();

			const { width, height } = measureBox(queryButton(name));

			expect(Math.min(width, height)).toBeGreaterThanOrEqual(MIN_HIT_AREA_PX);
		}
	);

	it('keeps each hit area around its visible bar', async () => {
		await renderEngaged();

		const outside = EDGE_MARKS.filter(({ region, name }) => {
			const area = measureBox(queryButton(name));
			const bar = measureBox(queryTimeSeriesDestination().getByMoveBar(region));
			return (
				bar.left < area.left ||
				bar.right > area.right ||
				bar.top < area.top ||
				bar.bottom > area.bottom
			);
		}).map(({ region }) => region);

		expect(outside).toEqual([]);
	});
});

describe('Panes move mode: stack mark', () => {
	it('draws the stack mark in two parts, where the top mark is a single bar', async () => {
		await renderEngagedStack();

		expect(readParts(STACK_MARK), 'the stack mark parts').toHaveLength(2);
		expect(readParts(TOP_MARK), 'the top mark parts').toHaveLength(1);
	});

	it('draws both parts of the stack mark in gray-8 at 70% opacity until the stack is selected', async () => {
		await renderEngagedStack();

		await Promise.all(
			readParts(STACK_MARK).map((part) => expect.element(part).toHaveStyle(UNSELECTED_BAR))
		);
	});

	it('draws both parts of the stack mark in solid info-dark when the stack is selected', async () => {
		await renderEngagedStack();

		await userEvent.keyboard('{ArrowUp}{ArrowUp}');

		await expect.element(queryButton(STACK_MARK)).toHaveFocus();
		await Promise.all(
			readParts(STACK_MARK).map((part) => expect.element(part).toHaveStyle(SELECTED_BAR))
		);
	});

	it('centers the stack mark over a region on the left side', async () => {
		await renderEngagedStack({ dropRegion: 'left' });

		await expect
			.poll(() => measureCenter(queryButton(STACK_MARK)))
			.toEqual(measureCenter(queryDropRegion()));
	});

	it('starts the left mark beside the inner edge of a region on the left side', async () => {
		await renderEngagedStack({ dropRegion: 'left' });
		const region = measureBox(queryDropRegion());

		await expect
			.poll(() => Math.round(measureBox(queryButton(LEFT_MARK)).left))
			.toBeGreaterThanOrEqual(Math.round(region.right));
	});

	it('keeps every mark apart from the others beside a region on the left side', async () => {
		await renderEngagedStack({ dropRegion: 'left' });

		await expect.poll(findTouchingMarks).toEqual([]);
	});
});

describe('Panes move mode: destination group', () => {
	it('makes each destination a group named for the move it offers', async () => {
		render(ControlledPanes, { accept: true, handles: true });

		await startMoveWithClick();

		await expect
			.poll(() => readLabels(queryDestinations('Camera')))
			.toEqual([TIME_SERIES, SENSOR_STAT, CAMERA_2]);
	});

	it('names the swap, the stack, and the four edge buttons the same whatever the selection', async () => {
		render(StackPanes, { hasTriggers: true });
		await startMoveWithKeyboard('Solo');
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		await expect.element(queryButton('Swap Solo with Camera A')).toHaveFocus();
		const names = [
			'Swap Solo with Camera A',
			'Stack Solo with Camera A at position 4 of 4',
			'Place Solo left of Camera A',
			'Place Solo right of Camera A',
			'Place Solo above Camera A',
			'Place Solo below Camera A'
		];
		function queryDestinationButtons() {
			return queryDestination('Move Solo to Camera A').getByRole('button');
		}
		expect(readLabels(queryDestinationButtons()), 'on the swap').toEqual(names);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(queryButton('Place Solo right of Camera A')).toHaveFocus();
		expect(readLabels(queryDestinationButtons()), 'on the right edge').toEqual(names);
	});

	it('shows the edge buttons when a hidden one takes focus on a quiet destination', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		queryButton('Place Camera above Sensor stat').element().focus();

		await expect.poll(readEngagedNames).toEqual([SENSOR_STAT]);
		expect(readMarkOpacities()).toEqual(SENSOR_STAT_MARKS);
		await expect
			.element(querySensorStatDestination().getByMovePreview())
			.toHaveAttribute('data-move-preview', 'top');
	});

	it('shows the full-pane preview and an inset link-colored outline on a focused swap', async () => {
		await renderEngaged();

		const swap = queryButton('Swap Camera with Time series');
		await expect.element(swap).toHaveFocus();
		await expect.element(swap).toHaveStyle({
			outlineStyle: 'solid',
			outlineWidth: '2px',
			outlineOffset: '-2px',
			outlineColor: LINK
		});
		await expect
			.poll(() => measureBox(queryTimeSeriesPreview()))
			.toEqual(measureBox(queryTimeSeriesDestination()));
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'center');
	});

	it('moves the one tab stop to the selected edge button', async () => {
		await renderEngaged();

		await userEvent.keyboard('{ArrowUp}');

		await expect
			.poll(() => readTabStops(queryTimeSeriesDestination()))
			.toEqual(['Place Camera above Time series']);
	});

	it('keeps the tab stop on the focused button when the pointer selects another edge', async () => {
		await renderEngaged();
		await commands.mouseMove(queryTimeSeriesDestination().selector, RIGHT);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');

		await userEvent.keyboard('{Tab}');

		await expect.element(queryButton('Swap Camera with Sensor stat')).toHaveFocus();
	});

	it('keeps the remembered edge as the one tab stop of a destination that is no longer engaged', async () => {
		await renderEngaged();
		await userEvent.hover(queryMoveTrigger('Camera'));

		await userEvent.keyboard('{ArrowRight}{Tab}');

		await expect.poll(readEngagedNames).toEqual([SENSOR_STAT]);
		expect(readMarkOpacities()).toEqual(SENSOR_STAT_MARKS);
		expect(readTabStops(queryTimeSeriesDestination())).toEqual([
			'Place Camera right of Time series'
		]);
	});

	it('keeps Tab on the remembered region of a destination the pointer rests over', async () => {
		await renderEngaged();
		await commands.mouseMove(querySensorStatDestination().selector, RIGHT);
		await expect
			.element(querySensorStatDestination().getByMovePreview())
			.toHaveAttribute('data-move-preview', 'right');

		await userEvent.keyboard('{Tab}');

		await expect.element(queryButton('Swap Camera with Sensor stat')).toHaveFocus();
	});

	it.each([
		{
			entry: 'Tab and then ArrowRight inside the destination',
			keys: '{Tab}{Tab}{ArrowRight}',
			remembered: 'Place Camera right of Time series'
		},
		{
			entry: 'ArrowDown from the moving pane',
			keys: '{ArrowDown}',
			remembered: 'Place Camera above Time series'
		}
	])(
		'lands Tab on a remembered edge without focusing the swap first, after $entry',
		async ({ keys, remembered }) => {
			render(ControlledPanes, { accept: true, handles: true });
			await startMoveWithKeyboard('Camera');
			await userEvent.keyboard(keys);
			await expect.element(queryButton(remembered)).toHaveFocus();
			await userEvent.keyboard('{Tab}');
			await expect.element(queryButton('Swap Camera with Sensor stat')).toHaveFocus();
			const focused: (string | null)[] = [];
			const controller = new AbortController();
			onTestFinished(() => controller.abort());
			document.addEventListener(
				'focusin',
				(event) => focused.push((event.target as Element).getAttribute('aria-label')),
				{ signal: controller.signal }
			);

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

			expect(focused).toEqual([remembered]);
		}
	);

	it('previews the edge of a button that takes focus without announcing it', async () => {
		await renderEngaged();

		queryButton('Place Camera below Time series').element().focus();

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'bottom');
		expect(readAnnouncement()).toBe(STARTED_CAMERA);
	});

	it('leaves the status text alone when Tab returns focus to a remembered edge', async () => {
		await renderEngaged();
		await userEvent.keyboard('{ArrowRight}{Tab}');

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(queryButton('Place Camera right of Time series')).toHaveFocus();
		expect(readAnnouncement()).toBe(STARTED_CAMERA);
	});

	it('places the pane on the right side when that bar is clicked', async () => {
		await renderEngaged();

		await userEvent.click(queryButton('Place Camera right of Time series'));

		await expect.poll(readAnnouncement).toBe('Camera placed right of Time series.');
	});

	it('places the side of a button clicked without a pointer, as assistive technology does', async () => {
		await renderEngaged();

		(queryButton('Place Camera left of Time series').element() as HTMLElement).click();

		await expect.poll(readAnnouncement).toBe('Camera placed left of Time series.');
	});
});

describe('Panes move mode: pointer preview', () => {
	it.each([
		{ from: RIGHT, to: TOP, region: 'top' },
		{ from: TOP, to: CENTER, region: 'center' },
		{ from: CENTER, to: RIGHT, region: 'right' }
	])('moves the preview to the $region region with the pointer', async ({ from, to, region }) => {
		render(BoundPanes, { handles: true });
		await startMoveWithClick();
		await commands.mouseMove(queryTimeSeriesDestination().selector, from);
		await expect.element(queryTimeSeriesPreview()).toBeInTheDocument();

		await commands.mouseMove(queryTimeSeriesDestination().selector, to);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', region);
	});

	it('leaves the status text alone while the mouse sweeps across the regions', async () => {
		render(BoundPanes, { handles: true });
		await startMoveWithClick();
		await expect.poll(readAnnouncement, { message: 'before the sweep' }).toBe(STARTED_CAMERA);

		await commands.mouseMove(queryTimeSeriesDestination().selector, RIGHT);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');
		await commands.mouseMove(queryTimeSeriesDestination().selector, LEFT);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'left');
		await commands.mouseMove(queryTimeSeriesDestination().selector, TOP);
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'top');

		expect(readAnnouncement()).toBe(STARTED_CAMERA);
	});

	it('covers the right half of the pane the way the drag indicator does', async () => {
		render(BoundPanes, { handles: true });
		await startMoveWithClick();

		await commands.mouseMove(queryTimeSeriesDestination().selector, RIGHT);

		await expect
			.poll(() => {
				const pane = measureBox(queryTimeSeriesDestination());
				const preview = measureBox(queryTimeSeriesPreview());
				return [
					(preview.left - pane.left) / pane.width,
					(preview.top - pane.top) / pane.height,
					preview.width / pane.width,
					preview.height / pane.height
				].map((fraction) => Math.round(fraction * 100) / 100);
			})
			.toEqual([0.5, 0, 0.5, 1]);
	});

	it('labels the preview with the moving pane', async () => {
		render(BoundPanes, { handles: true });
		await startMoveWithClick();

		await commands.mouseMove(queryTimeSeriesDestination().selector, RIGHT);

		await expect.element(queryTimeSeriesPreview()).toHaveTextContent(/^\s*Camera\s*$/);
	});
});

describe('Panes move mode: keyboard selection', () => {
	it('starts every move on the swap, whatever an earlier move selected', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();
		await userEvent.keyboard('{ArrowRight}{Escape}');
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);

		await startMoveOnFirstDestination();

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'center');
	});
});

describe('Panes move mode: touch', () => {
	it('previews the tapped region on the first tap without placing the pane', async () => {
		const { component } = await renderMoving();

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');
		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		expect(component.readLayout()).toEqual(layoutRoot);
	});

	it('moves the preview when a different region is tapped', async () => {
		const { component } = await renderMoving();
		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await tapAt(queryTimeSeriesDestination(), LEFT);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'left');
		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
		expect(component.readLayout()).toEqual(layoutRoot);
	});

	it('places the pane when the previewed region is tapped again', async () => {
		const { component } = await renderMoving();
		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.poll(readAnnouncement).toBe('Camera placed right of Time series.');
		expect(queryDestinations('Camera').elements()).toHaveLength(0);
		expect(component.readLayout()).toMatchObject(cameraRightOfTimeSeries);
	});

	it('does not place the pane when a tap returns to a region the preview left', async () => {
		await renderMoving();
		await tapAt(queryTimeSeriesDestination(), RIGHT);
		await tapAt(queryTimeSeriesDestination(), LEFT);

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');
		expect(
			queryDestinations('Camera').elements(),
			'a tap on the earlier region placed the pane'
		).toHaveLength(DESTINATION_COUNT);
	});

	it('previews instead of placing when another destination is tapped', async () => {
		await renderMoving();
		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await tapAt(querySensorStatDestination(), RIGHT);

		await expect
			.element(querySensorStatDestination().getByMovePreview())
			.toHaveAttribute('data-move-preview', 'right');
		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('previews again when a destination is tapped after another took the preview', async () => {
		await renderMoving();
		await tapAt(queryTimeSeriesDestination(), RIGHT);
		await tapAt(querySensorStatDestination(), RIGHT);

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');
		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('previews the tapped region over a selection the keyboard made on the same destination', async () => {
		render(BoundPanes, { handles: true });
		await startMoveOnFirstDestination();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'left');

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.element(queryTimeSeriesPreview()).toHaveAttribute('data-move-preview', 'right');
	});

	it('announces the tapped region', async () => {
		await renderMoving();

		await tapAt(queryTimeSeriesDestination(), RIGHT);

		await expect.poll(readAnnouncement).toBe('Place Camera right of Time series');
	});
});

describe('Panes move mode: inert panes', () => {
	it('makes every destination pane inert and leaves the moving pane alone', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		expect(readInertStates(), 'before move mode').toEqual([false, false, false, false]);

		await startMoveWithClick();

		expect(readInertStates(), 'in move mode').toEqual([false, true, true, true]);
	});

	it('makes the panes interactive again after a placement', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		await userEvent.click(queryButton('Swap Camera with Time series'));

		await expect.poll(readInertStates).toEqual([false, false, false, false]);
	});

	it('puts the destination, not a control inside the pane, under a click', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();

		await commands.mouseMove(queryMoveTrigger('Time series').selector, LOWER_LEFT_OF_CONTROL);
		await commands.mouseDown();
		await commands.mouseUp();

		await expect.poll(readAnnouncement).toBe('Camera placed left of Time series.');
	});

	it('makes the resize separators inert in move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		function querySeparators() {
			return page.getByRole('separator').elements();
		}
		expect(
			querySeparators().map((separator) => separator.hasAttribute('inert')),
			'before move mode'
		).toEqual([false, false, false]);

		await startMoveWithClick();

		expect(
			querySeparators().map((separator) => separator.hasAttribute('inert')),
			'in move mode'
		).toEqual([true, true, true]);
	});
});

describe('Panes move mode: leaving the view', () => {
	it('cancels move mode with the layout unchanged when Tab leaves the last destination', async () => {
		const received: (LayoutNode<PaneData> | undefined)[] = [];
		const { component } = render(ControlledPanes, {
			accept: true,
			received,
			handles: true
		});
		await startMoveWithKeyboard('Camera');
		await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}');
		await expect.element(queryButton('Swap Camera with Camera 2')).toHaveFocus();

		await userEvent.keyboard('{Tab}');

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readAnnouncement()).toBe('Move canceled.');
		expect(received).toEqual([]);
		expect(component.readLayout()).toBe(layoutRoot);
	});

	it('cancels move mode when focus moves to a control outside the view', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithKeyboard('Camera');

		queryOutsideButton().element().focus();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readPressedStates()).toEqual(['false', 'false', 'false', 'false']);
	});

	it('leaves focus where it went when it left the view', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithKeyboard('Camera');

		queryOutsideButton().element().focus();
		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);

		await expect.element(queryOutsideButton()).toHaveFocus();
	});

	it('keeps move mode when focus moves to the moving pane handle', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

		await expect.element(queryMoveTrigger('Camera')).toHaveFocus();
		expect(queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('places the pane when a destination other than the focused one is clicked', async () => {
		const received: (LayoutNode<PaneData> | undefined)[] = [];
		render(ControlledPanes, { accept: true, received, handles: true });
		await startMoveOnFirstDestination();

		await userEvent.click(queryButton('Swap Camera with Sensor stat'));

		await expect.poll(() => received).toHaveLength(1);
		expect(readAnnouncement()).toBe('Camera swapped with Sensor stat.');
	});

	it('keeps move mode when a press inside the view leaves focus on nothing', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();
		onTestFinished(() => commands.mouseUp());
		await userEvent.hover(queryMoveTrigger('Camera'));

		await commands.mouseDown();
		(document.activeElement as HTMLElement).blur();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(DESTINATION_COUNT);
	});

	it('cancels move mode when focus is lost after the press ended', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveOnFirstDestination();
		await commands.mouseMove(page.getByRole('region', { name: 'Camera', exact: true }).selector);
		await commands.mouseDown();
		await commands.mouseUp();

		(document.activeElement as HTMLElement).blur();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
	});

	it('cancels instead of restarting when the pressed handle is clicked and focus lands on nothing', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		await startMoveWithClick();
		await expect.element(page.getByPane(ids.mycam)).toHaveFocus();
		await userEvent.hover(queryMoveTrigger('Camera'));
		await commands.mouseDown();
		(document.activeElement as HTMLElement).blur();

		await commands.mouseUp();

		await expect.poll(() => queryDestinations('Camera').elements()).toHaveLength(0);
		expect(readPressedStates()).toEqual(['false', 'false', 'false', 'false']);
	});

	it('announces nothing when focus leaves the view outside move mode', async () => {
		render(ControlledPanes, { accept: true, handles: true });
		queryMoveTrigger('Camera').element().focus();

		queryOutsideButton().element().focus();

		await expect.element(queryOutsideButton()).toHaveFocus();
		expect(readAnnouncement()).toBe('');
	});
});

describe('Panes move mode: motion', () => {
	afterEach(() => setReducedMotion('no-preference'));

	it('animates the preview when motion is not reduced', async () => {
		await setReducedMotion('no-preference');

		await renderEngaged();

		await expect.element(queryTimeSeriesPreview()).toHaveStyle({ transitionDuration: '0.15s' });
	});

	it('does not animate the preview under prefers-reduced-motion', async () => {
		await setReducedMotion('reduce');

		await renderEngaged();

		await expect.element(queryTimeSeriesPreview()).toHaveStyle({ transitionDuration: '0s' });
	});
});
