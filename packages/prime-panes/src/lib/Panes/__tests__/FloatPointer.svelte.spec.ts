import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';

import FloatDragPanes from '../../../../test/fixtures/FloatDragPanes.svelte';
import { moveInBox, rectToStyle } from '../../../../test/floats.ts';
import type { Point } from '../../../../test/input-commands.ts';
import {
	buildPane,
	createFloatLayout,
	createNestedFloatLayout,
	expectFloat,
	expectStack,
	floatIds,
	nestedFloatIds
} from '../../../../test/layouts.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import type { FloatRect, LayoutNode } from '../../layout.ts';
import { HOLD_TO_DRAG_MS } from '../classify-press.ts';
import { listPanes } from '../list-panes.ts';

const OTHER: FloatRect = { x: 40, y: 360, width: 200, height: 150 };
const WINDOW: FloatRect = { x: 300, y: 100, width: 240, height: 160 };
const HEADER_CENTER = { x: 120, y: 12 };
const PRESS_IN_BOX = { x: WINDOW.x + HEADER_CENTER.x, y: WINDOW.y + HEADER_CENTER.y };
const DRAG_PX = 100;
const SUB_PIXEL_PX = 0.4;
const SECOND_MOVE_DOWN_PX = 50;
const MOVED: FloatRect = { ...WINDOW, x: 400, y: 200 };
const FOLLOWED: FloatRect = { ...WINDOW, x: 200, y: 150 };
const BOX_CORNER = { x: 790, y: 590 };
const CLAMPED: FloatRect = { ...WINDOW, x: 560, y: 440 };
const BASE_LEFT_TOP = 'base-left-top';
const BASE_LEFT_BOTTOM = 'base-left-bottom';
const SHIFT_DRAG = { x: 200, y: 150 };
const PRESS_AT_HEADER_IN_BOX = { x: 120, y: 12 };
const OVER_BASE_RIGHT = { x: 760, y: 300 };
const UNDER_POINTER: FloatRect = { ...WINDOW, x: 560, y: 288 };
const BASE_LEFT_TOP_SIZE = { width: 400, height: 300 };

interface FloatDragProps {
	vetoesWrites?: boolean;
	dragTarget?: 'float' | 'stack';
	reorderable?: boolean;
	layout?: LayoutNode<PaneData>;
}

type FloatDragComponent = ReturnType<typeof renderWindows>;

function renderWindows({ layout: custom, ...props }: FloatDragProps = {}) {
	const layout = expectFloat(custom ?? createFloatLayout());
	const [entryA, entryB] = layout.floats;
	const initial = {
		...layout,
		floats: [
			{ ...entryA!, rect: OTHER },
			{ ...entryB!, rect: WINDOW }
		]
	};

	return render(FloatDragPanes, { props: { initial, ...props } }).component;
}

function findStoredRect(component: FloatDragComponent, entryId: string) {
	return expectFloat(component.readLayout()).floats.find((entry) => entry.id === entryId)?.rect;
}

function queryWindow() {
	return page.getByFloatEntry(floatIds.entryB);
}

function queryHeader(paneId: string) {
	return page.getByPaneHeader(paneId);
}

function buildLayoutWithBaseLeft(baseLeft: LayoutNode<PaneData>) {
	return {
		...expectFloat(createFloatLayout()),
		base: {
			type: 'split' as const,
			id: 'base-row',
			direction: 'row' as const,
			ratio: 0.5,
			first: {
				type: 'split' as const,
				id: 'base-column',
				direction: 'column' as const,
				ratio: 0.5,
				first: baseLeft,
				second: buildPane(BASE_LEFT_BOTTOM, BASE_LEFT_BOTTOM)
			},
			second: buildPane(floatIds.baseRight, floatIds.baseRight)
		}
	};
}

function readFloats(component: FloatDragComponent) {
	return expectFloat(component.readLayout()).floats;
}

function readBaseIds(component: FloatDragComponent) {
	return listPanes(expectFloat(component.readLayout()).base).map((node) => node.id);
}

function moveBy(dx: number, dy: number) {
	return moveInBox({ x: PRESS_IN_BOX.x + dx, y: PRESS_IN_BOX.y + dy });
}

function holdShift() {
	return userEvent.keyboard('{Shift>}');
}

function releaseShift() {
	return userEvent.keyboard('{/Shift}');
}

function movePointerOverBaseRight() {
	return commands.mouseMove(page.getByPane(floatIds.baseRight).selector, { x: '90%', y: '50%' });
}

async function pressHeader(paneId: string, at: Point = HEADER_CENTER) {
	await commands.mouseMove(queryHeader(paneId).selector, at);
	await commands.mouseDown();
}

async function dragWindowBy(dx: number, dy: number) {
	await pressHeader(floatIds.paneB);
	await moveBy(dx, dy);
}

async function dragWindowTwice() {
	await dragWindowBy(DRAG_PX, DRAG_PX);
	await moveBy(-DRAG_PX, SECOND_MOVE_DOWN_PX);
}

async function dragBaseLeftOverBaseRight() {
	await pressHeader(floatIds.baseLeft);
	await commands.mouseMove(page.getByPane(floatIds.baseRight).selector, { x: '90%', y: '50%' });
}

async function moveWindowOverBaseRight() {
	await pressHeader(floatIds.paneB);
	await moveInBox(OVER_BASE_RIGHT);
}

describe('FloatPointer reposition', () => {
	it('moves the window under the pointer without writing while the press is held', async () => {
		const component = renderWindows();

		await dragWindowBy(DRAG_PX, DRAG_PX);

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));
		expect(component.readWrites(), 'the press raises nothing, since entry-b is on top').toBe(0);
		expect(findStoredRect(component, floatIds.entryB)).toEqual(WINDOW);
		await commands.mouseUp();
	});

	it('writes the moved rect once on release', async () => {
		const component = renderWindows();
		await dragWindowBy(DRAG_PX, DRAG_PX);

		await commands.mouseUp();

		await expect.poll(() => findStoredRect(component, floatIds.entryB)).toEqual(MOVED);
		expect(component.readWrites()).toBe(1);
		expect(findStoredRect(component, floatIds.entryA)).toEqual(OTHER);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));
	});

	it('follows the pointer through several moves', async () => {
		renderWindows();

		await dragWindowTwice();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(FOLLOWED));
		await commands.mouseUp();
	});

	it('writes the rect of the last move on release', async () => {
		const component = renderWindows();
		await dragWindowTwice();

		await commands.mouseUp();

		await expect.poll(() => findStoredRect(component, floatIds.entryB)).toEqual(FOLLOWED);
		expect(component.readWrites()).toBe(1);
	});

	it('writes whole pixels for a sub-pixel pointer move', async () => {
		const component = renderWindows();
		await dragWindowBy(DRAG_PX + SUB_PIXEL_PX, DRAG_PX + SUB_PIXEL_PX);

		await commands.mouseUp();

		await expect.poll(() => findStoredRect(component, floatIds.entryB)).toEqual(MOVED);
	});

	it('shows none of the pane drag feedback while the window moves', async () => {
		renderWindows();

		await dragWindowBy(DRAG_PX, DRAG_PX);

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));
		await expect.element(page.getByDraggingPanes()).not.toBeInTheDocument();
		await expect.element(page.getByDragGhost()).not.toBeInTheDocument();
		await expect.element(page.getByDropIndicator()).not.toBeInTheDocument();
		await commands.mouseUp();
	});

	it('keeps the window inside the box while it moves', async () => {
		renderWindows();

		await pressHeader(floatIds.paneB);
		await moveInBox(BOX_CORNER);

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(CLAMPED));
		await commands.mouseUp();
	});

	it('writes the clamped rect on release', async () => {
		const component = renderWindows();
		await pressHeader(floatIds.paneB);
		await moveInBox(BOX_CORNER);

		await commands.mouseUp();

		await expect.poll(() => findStoredRect(component, floatIds.entryB)).toEqual(CLAMPED);
		expect(component.readWrites()).toBe(1);
	});

	it('writes nothing when the pointer returns to where the press began', async () => {
		const component = renderWindows();
		await dragWindowBy(DRAG_PX, DRAG_PX);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));

		await moveBy(0, 0);
		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});

	it('snaps the window back when the binding vetoes the write', async () => {
		const component = renderWindows({ vetoesWrites: true });
		await dragWindowBy(DRAG_PX, DRAG_PX);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));

		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(1);
		expect(findStoredRect(component, floatIds.entryB)).toEqual(WINDOW);
	});

	it('leaves the window in place when the panes are not reorderable', async () => {
		const component = renderWindows({ reorderable: false });

		await dragWindowBy(DRAG_PX, DRAG_PX);
		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});
});

describe('FloatPointer press rules', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([0, 3])('writes no rect for a press that moves %ipx', async (distance) => {
		const component = renderWindows();

		await pressHeader(floatIds.paneB);
		await commands.mouseMove(queryHeader(floatIds.paneB).selector, {
			x: HEADER_CENTER.x + distance,
			y: HEADER_CENTER.y
		});

		await commands.mouseUp();

		await expect.element(page.getByDraggingPanes()).not.toBeInTheDocument();
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});

	it('starts no drag from a control that moves before the hold ends', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const component = renderWindows();
		const menu = queryHeader(floatIds.paneB).getByRole('button', {
			name: `Menu ${floatIds.paneB}`,
			exact: true
		});

		await commands.mouseMove(menu.selector);
		await commands.mouseDown();
		vi.advanceTimersByTime(HOLD_TO_DRAG_MS - 1);
		await moveBy(DRAG_PX, DRAG_PX);
		await commands.mouseUp();

		await expect.element(page.getByDraggingPanes()).not.toBeInTheDocument();
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});
});

describe('FloatPointer cancellation', () => {
	it('restores the window on Escape', async () => {
		renderWindows();
		await dragWindowBy(DRAG_PX, DRAG_PX);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));

		await userEvent.keyboard('{Escape}');

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		await commands.mouseUp();
	});

	it('ignores the rest of a press that Escape ended', async () => {
		const component = renderWindows();
		await dragWindowBy(DRAG_PX, DRAG_PX);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));
		await userEvent.keyboard('{Escape}');

		await moveBy(DRAG_PX * 2, DRAG_PX);
		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		await expect.element(page.getByDraggingPanes()).not.toBeInTheDocument();
		expect(component.readWrites()).toBe(0);
	});

	it('cancels the move without a write when the window loses focus', async () => {
		const component = renderWindows();
		await dragWindowBy(DRAG_PX, DRAG_PX);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));

		window.dispatchEvent(new Event('blur'));
		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});

	it('cancels the move without a write when the browser cancels the pointer', async () => {
		const component = renderWindows();
		const box = page.getByFloat(floatIds.float).selector;
		await commands.touchStart(queryHeader(floatIds.paneB).selector);
		await commands.touchMove(box, { x: PRESS_IN_BOX.x, y: PRESS_IN_BOX.y + DRAG_PX / 2 });
		await commands.touchMove(box, { x: PRESS_IN_BOX.x + DRAG_PX, y: PRESS_IN_BOX.y + DRAG_PX });
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(MOVED));

		await commands.touchCancel();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
		expect(component.readWrites()).toBe(0);
	});
});

describe('FloatPointer outside a float', () => {
	it('shows the pane drag feedback for a base pane', async () => {
		renderWindows();

		await dragBaseLeftOverBaseRight();

		await expect.element(page.getByDragGhost()).toHaveTextContent(floatIds.baseLeft);
		await expect.element(page.getByDropIndicator()).toBeInTheDocument();
		await commands.mouseUp();
	});

	it('docks a base pane where it drops, leaving the windows in place', async () => {
		const component = renderWindows();
		await dragBaseLeftOverBaseRight();

		await commands.mouseUp();

		await expect
			.poll(() => listPanes(expectFloat(component.readLayout()).base).map((pane) => pane.id))
			.toEqual([floatIds.baseRight, floatIds.baseLeft]);

		expect(component.readWrites()).toBe(1);
		expect(findStoredRect(component, floatIds.entryA)).toEqual(OTHER);
		expect(findStoredRect(component, floatIds.entryB)).toEqual(WINDOW);
	});
});

describe('FloatPointer Shift', () => {
	afterEach(releaseShift);

	describe('on a floating pane', () => {
		it('shows the pane drag feedback in place of moving the window', async () => {
			renderWindows();

			await holdShift();
			await pressHeader(floatIds.paneB);
			await movePointerOverBaseRight();

			await expect.element(page.getByDragGhost()).toHaveTextContent(floatIds.paneB);
			await expect.element(page.getByDropIndicator()).toBeInTheDocument();
			await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
			await commands.mouseUp();
		});

		it('docks the pane into the base, dropping its emptied window', async () => {
			const component = renderWindows();
			await holdShift();
			await pressHeader(floatIds.paneB);
			await movePointerOverBaseRight();

			await commands.mouseUp();

			await expect
				.poll(() => readBaseIds(component))
				.toEqual([floatIds.baseLeft, floatIds.baseRight, floatIds.paneB]);

			expect(readFloats(component).map((entry) => entry.id)).toEqual([floatIds.entryA]);
			expect(findStoredRect(component, floatIds.entryA)).toEqual(OTHER);
			expect(component.readWrites()).toBe(1);
			await expect.element(queryWindow()).not.toBeInTheDocument();
		});

		it('docks only the pane holding the trigger when the window holds a split', async () => {
			const component = renderWindows({ layout: createNestedFloatLayout() });
			const splitHeader = queryHeader(nestedFloatIds.splitFirst);

			await holdShift();
			await commands.mouseMove(splitHeader.selector, { x: 50, y: 12 });
			await commands.mouseDown();
			await movePointerOverBaseRight();
			await commands.mouseUp();

			await expect
				.poll(() => readBaseIds(component))
				.toEqual([floatIds.baseLeft, floatIds.baseRight, nestedFloatIds.splitFirst]);

			const entryA = readFloats(component).find((entry) => entry.id === floatIds.entryA);
			expect(entryA?.content).toEqual(
				buildPane(nestedFloatIds.splitSecond, nestedFloatIds.splitSecond)
			);

			expect(
				component.readWrites(),
				'one write raises the lower window and one docks the pane'
			).toBe(2);
		});

		it('docks the whole stack when the window holds a stack', async () => {
			const component = renderWindows({ layout: createNestedFloatLayout() });

			await holdShift();
			await pressHeader(nestedFloatIds.stackFirst);
			await movePointerOverBaseRight();
			await commands.mouseUp();

			await expect
				.poll(() => readFloats(component).map((entry) => entry.id))
				.toEqual([floatIds.entryA]);

			const base = expectFloat(component.readLayout()).base;
			const stacked = listPanes(base).map((node) => node.id);
			expect(stacked).toEqual([
				floatIds.baseLeft,
				floatIds.baseRight,
				nestedFloatIds.stackFirst,
				nestedFloatIds.stackSecond
			]);

			expect(component.readWrites()).toBe(1);
		});
	});

	describe('on the base', () => {
		it('floats the pane at the pointer, keeping the grabbed point under it', async () => {
			const component = renderWindows({
				layout: buildLayoutWithBaseLeft(buildPane(BASE_LEFT_TOP, BASE_LEFT_TOP))
			});

			await holdShift();
			await pressHeader(BASE_LEFT_TOP);
			await moveInBox({
				x: PRESS_AT_HEADER_IN_BOX.x + SHIFT_DRAG.x,
				y: PRESS_AT_HEADER_IN_BOX.y + SHIFT_DRAG.y
			});

			await commands.mouseUp();

			const floated = { ...SHIFT_DRAG, ...BASE_LEFT_TOP_SIZE };
			await expect.poll(() => readFloats(component)).toHaveLength(3);
			const entry = readFloats(component).at(-1)!;
			expect(entry.content).toEqual(buildPane(BASE_LEFT_TOP, BASE_LEFT_TOP));
			expect(entry.rect).toEqual(floated);
			expect(readBaseIds(component)).toEqual([BASE_LEFT_BOTTOM, floatIds.baseRight]);
			expect(component.readWrites()).toBe(1);
			await expect.element(page.getByFloatEntry(entry.id)).toHaveStyle(rectToStyle(floated));
		});

		it('shows the ghost without drop regions while it floats', async () => {
			renderWindows();

			await holdShift();
			await pressHeader(floatIds.baseLeft);
			await movePointerOverBaseRight();

			await expect.element(page.getByDragGhost()).toHaveTextContent(floatIds.baseLeft);
			await expect.element(page.getByDropIndicator()).not.toBeInTheDocument();
			await commands.mouseUp();
		});

		it('floats the whole stack for a stack drag', async () => {
			const component = renderWindows({
				dragTarget: 'stack',
				layout: buildLayoutWithBaseLeft({
					type: 'stack',
					id: 'base-stack',
					panes: [buildPane('tab-one', 'tab-one'), buildPane('tab-two', 'tab-two')],
					activeId: 'tab-one'
				})
			});

			await holdShift();
			await pressHeader('tab-one');
			await moveInBox({
				x: PRESS_AT_HEADER_IN_BOX.x + SHIFT_DRAG.x,
				y: PRESS_AT_HEADER_IN_BOX.y + SHIFT_DRAG.y
			});

			await commands.mouseUp();

			await expect.poll(() => readFloats(component)).toHaveLength(3);
			const entry = readFloats(component).at(-1)!;
			expect(expectStack(entry.content).panes.map((node) => node.id)).toEqual([
				'tab-one',
				'tab-two'
			]);

			expect(entry.rect).toEqual({ ...SHIFT_DRAG, ...BASE_LEFT_TOP_SIZE });
			expect(readBaseIds(component)).toEqual([BASE_LEFT_BOTTOM, floatIds.baseRight]);
			expect(component.readWrites()).toBe(1);
		});
	});

	describe('pressed mid-drag', () => {
		it('returns the window to its stored rect as the drag turns into a pane drag', async () => {
			renderWindows();
			await moveWindowOverBaseRight();
			await expect.element(page.getByDragGhost()).not.toBeInTheDocument();

			await holdShift();

			await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
			await expect.element(page.getByDragGhost()).toHaveTextContent(floatIds.paneB);
			await expect.element(page.getByDropIndicator()).toBeInTheDocument();
			await commands.mouseUp();
		});

		it('docks the pane on release once Shift has turned the drag', async () => {
			const component = renderWindows();
			await moveWindowOverBaseRight();
			await holdShift();
			await expect.element(page.getByDropIndicator()).toBeInTheDocument();

			await commands.mouseUp();

			await expect.poll(() => readBaseIds(component)).toContain(floatIds.paneB);
			expect(readFloats(component).map((entry) => entry.id)).toEqual([floatIds.entryA]);
			expect(component.readWrites()).toBe(1);
		});

		it('resumes moving the window under the pointer when Shift is released', async () => {
			renderWindows();
			await moveWindowOverBaseRight();
			await holdShift();
			await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));

			await releaseShift();

			await expect.element(queryWindow()).toHaveStyle(rectToStyle(UNDER_POINTER));
			await expect.element(page.getByDragGhost()).not.toBeInTheDocument();
			await expect.element(page.getByDropIndicator()).not.toBeInTheDocument();
			await commands.mouseUp();
		});

		it('writes the window rect, not a dock, on release once Shift is released', async () => {
			const component = renderWindows();
			await moveWindowOverBaseRight();
			await holdShift();
			await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
			await releaseShift();

			await commands.mouseUp();

			await expect.poll(() => findStoredRect(component, floatIds.entryB)).toEqual(UNDER_POINTER);
			expect(readBaseIds(component)).toEqual([floatIds.baseLeft, floatIds.baseRight]);
			expect(component.readWrites()).toBe(1);
		});

		it('switches a base drag from docking to floating when Shift is pressed', async () => {
			renderWindows();
			await pressHeader(floatIds.baseLeft);
			await movePointerOverBaseRight();
			await expect.element(page.getByDropIndicator()).toBeInTheDocument();

			await holdShift();

			await expect.element(page.getByDragGhost()).toHaveTextContent(floatIds.baseLeft);
			await expect.element(page.getByDropIndicator()).not.toBeInTheDocument();
			await commands.mouseUp();
		});

		it('switches a base drag back to docking when Shift is released', async () => {
			renderWindows();
			await pressHeader(floatIds.baseLeft);
			await movePointerOverBaseRight();
			await holdShift();
			await expect.element(page.getByDropIndicator()).not.toBeInTheDocument();

			await releaseShift();

			await expect.element(page.getByDropIndicator()).toBeInTheDocument();
			await commands.mouseUp();
		});
	});

	describe('cancellation', () => {
		it('writes nothing when Escape ends a Shift drag that would dock a window', async () => {
			const component = renderWindows();
			await holdShift();
			await pressHeader(floatIds.paneB);
			await movePointerOverBaseRight();
			await expect.element(page.getByDropIndicator()).toBeInTheDocument();

			await userEvent.keyboard('{Escape}');
			await commands.mouseUp();

			await expect.element(page.getByDragGhost()).not.toBeInTheDocument();
			await expect.element(queryWindow()).toHaveStyle(rectToStyle(WINDOW));
			expect(readBaseIds(component)).toEqual([floatIds.baseLeft, floatIds.baseRight]);
			expect(component.readWrites()).toBe(0);
		});

		it('writes nothing when Escape ends a Shift drag that would float a pane', async () => {
			const component = renderWindows();
			await holdShift();
			await pressHeader(floatIds.baseLeft);
			await movePointerOverBaseRight();
			await expect.element(page.getByDragGhost()).toBeInTheDocument();

			await userEvent.keyboard('{Escape}');
			await commands.mouseUp();

			await expect.element(page.getByDragGhost()).not.toBeInTheDocument();
			expect(readFloats(component)).toHaveLength(2);
			expect(component.readWrites()).toBe(0);
		});

		it('writes nothing when the window loses focus during a Shift drag that would float a pane', async () => {
			const component = renderWindows();
			await holdShift();
			await pressHeader(floatIds.baseLeft);
			await movePointerOverBaseRight();
			await expect.element(page.getByDragGhost()).toBeInTheDocument();

			window.dispatchEvent(new Event('blur'));
			await commands.mouseUp();

			await expect.element(page.getByDragGhost()).not.toBeInTheDocument();
			expect(readFloats(component)).toHaveLength(2);
			expect(component.readWrites()).toBe(0);
		});
	});
});
