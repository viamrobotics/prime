import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';

import FloatDragPanes from '../../../../test/fixtures/FloatDragPanes.svelte';
import {
	buildPane,
	createFloatLayout,
	createNestedFloatLayout,
	expectFloat,
	floatIds,
	nestedFloatIds
} from '../../../../test/layouts.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import { queryButton, queryDestination, queryMoveTrigger } from '../../../../test/locators.ts';
import {
	readAnnouncement,
	recordDefaultPrevented,
	startMoveWithKeyboard
} from '../../../../test/move-mode.ts';
import type { FloatRect, LayoutNode } from '../../layout.ts';

const OTHER: FloatRect = { x: 450, y: 20, width: 200, height: 150 };
const WINDOW: FloatRect = { x: 450, y: 300, width: 240, height: 160 };
const FLOATED_BASE_LEFT: FloatRect = { x: 10, y: 10, width: 400, height: 600 };
const STACK_LABEL = `${nestedFloatIds.stackFirst} and ${nestedFloatIds.stackSecond}`;
const OUTSIDE_EVERY_FIXTURE = { x: '99%', y: '99%' } as const;

interface WindowProps {
	layout?: LayoutNode<PaneData>;
	vetoesWrites?: boolean;
	floatingMoveTarget?: 'pane' | 'stack' | 'float';
}

type WindowsComponent = ReturnType<typeof renderWindows>;

function renderWindows({ layout: custom, ...props }: WindowProps = {}) {
	const layout = expectFloat(custom ?? createFloatLayout());
	const rects = [OTHER, WINDOW];
	const initial = {
		...layout,
		floats: layout.floats.map((entry, index) => ({ ...entry, rect: rects[index] ?? WINDOW }))
	};

	return render(FloatDragPanes, { props: { floatingMoveTarget: 'pane', ...props, initial } })
		.component;
}

function renderStackWindow() {
	const nested = expectFloat(createNestedFloatLayout());
	const layout = { ...nested, floats: [nested.floats[1]!] };
	return renderWindows({ layout, floatingMoveTarget: 'float' });
}

function renderLayers() {
	return renderWindows({ layout: createNestedFloatLayout() });
}

function readEntries(component: WindowsComponent) {
	const layout = component.readLayout();
	return layout?.type === 'float' ? layout.floats : [];
}

function queryFloatChoice(label: string) {
	return page.getByRole('button', { name: `Float ${label}`, exact: true });
}

function queryFloatChoices() {
	return page.getByRole('button', { name: /^Float / });
}

async function focusButton(name: string) {
	queryButton(name).element().focus();
	await expect.element(queryButton(name)).toHaveFocus();
}

async function startWindowMove(label: string, landing: string) {
	queryMoveTrigger(label).element().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(queryButton(landing)).toHaveFocus();
}

async function startStackWindowMove() {
	queryMoveTrigger(nestedFloatIds.stackFirst).element().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByMovingPane()).toBeInTheDocument();
}

async function dockOntoPaneA() {
	const component = renderWindows();
	await startWindowMove(floatIds.paneB, `Swap ${floatIds.paneB} with ${floatIds.baseLeft}`);

	await focusButton(`Swap ${floatIds.paneB} with ${floatIds.paneA}`);
	await userEvent.keyboard('{ArrowRight}{Enter}');
	return component;
}

describe('FloatKeyboard: floating the moving base pane', () => {
	it('floats the moving base pane where it is drawn, offset by one step', async () => {
		const component = renderWindows();
		await startMoveWithKeyboard(floatIds.baseLeft);

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await expect.element(queryFloatChoice(floatIds.baseLeft)).toHaveFocus();
		await userEvent.keyboard('{Enter}');

		await expect.poll(() => readEntries(component)).toHaveLength(3);
		const floated = readEntries(component).at(-1)!;
		expect(floated.content).toEqual(buildPane(floatIds.baseLeft, floatIds.baseLeft));
		expect(floated.rect).toEqual(FLOATED_BASE_LEFT);
		expect(expectFloat(component.readLayout()).base).toEqual(
			buildPane(floatIds.baseRight, floatIds.baseRight)
		);

		expect(readAnnouncement()).toBe(`Floated ${floatIds.baseLeft}.`);
	});

	it('returns focus to the floated pane', async () => {
		renderWindows();
		await startMoveWithKeyboard(floatIds.baseLeft);

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Enter}');

		await expect.element(queryMoveTrigger(floatIds.baseLeft)).toHaveFocus();
	});

	it('offers no Float to a pane that is already in a window', async () => {
		renderWindows();
		await startMoveWithKeyboard(floatIds.baseLeft);
		await expect.element(queryFloatChoices()).toBeInTheDocument();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByMovingPane()).not.toBeInTheDocument();

		await startWindowMove(floatIds.paneB, `Swap ${floatIds.paneB} with ${floatIds.baseLeft}`);

		await expect.element(queryFloatChoices()).not.toBeInTheDocument();
	});

	it('reports a float the layout binding vetoed as not moved', async () => {
		const component = renderWindows({ vetoesWrites: true });
		const before = component.readLayout();
		await startMoveWithKeyboard(floatIds.baseLeft);

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Enter}');

		await expect.poll(readAnnouncement).toBe(`${floatIds.baseLeft} was not moved.`);
		expect(component.readLayout()).toBe(before);
	});
});

describe('FloatKeyboard: docking the moving window pane', () => {
	it('docks onto a base destination and drops the emptied window', async () => {
		const component = renderWindows();
		await startWindowMove(floatIds.paneB, `Swap ${floatIds.paneB} with ${floatIds.baseLeft}`);

		await focusButton(`Swap ${floatIds.paneB} with ${floatIds.baseRight}`);
		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect
			.poll(() => readEntries(component).map((entry) => entry.id))
			.toEqual([floatIds.entryA]);

		expect(expectFloat(component.readLayout()).base).toEqual({
			type: 'split',
			id: floatIds.base,
			direction: 'row',
			ratio: 0.5,
			first: buildPane(floatIds.baseLeft, floatIds.baseLeft),
			second: {
				type: 'split',
				id: expect.any(String),
				direction: 'row',
				ratio: 0.5,
				first: buildPane(floatIds.baseRight, floatIds.baseRight),
				second: buildPane(floatIds.paneB, floatIds.paneB)
			}
		});

		expect(readAnnouncement()).toBe(`Docked ${floatIds.paneB} right of ${floatIds.baseRight}.`);
	});

	it('moves focus to the docked pane', async () => {
		renderWindows();
		await startWindowMove(floatIds.paneB, `Swap ${floatIds.paneB} with ${floatIds.baseLeft}`);

		await focusButton(`Swap ${floatIds.paneB} with ${floatIds.baseRight}`);
		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.element(queryMoveTrigger(floatIds.paneB)).toHaveFocus();
	});

	it('offers the panes of other windows as destinations', async () => {
		const component = await dockOntoPaneA();

		await expect
			.poll(() => readEntries(component).map((entry) => entry.id))
			.toEqual([floatIds.entryA]);

		expect(readEntries(component)[0]!.content).toEqual({
			type: 'split',
			id: expect.any(String),
			direction: 'row',
			ratio: 0.5,
			first: buildPane(floatIds.paneA, floatIds.paneA),
			second: buildPane(floatIds.paneB, floatIds.paneB)
		});
	});

	it('calls a landing in another window a placement', async () => {
		await dockOntoPaneA();

		await expect
			.poll(readAnnouncement)
			.toBe(`${floatIds.paneB} placed right of ${floatIds.paneA}.`);
	});
});

describe('FloatKeyboard: MoveTrigger with target="float"', () => {
	it('reports the trigger as pressed once the window moves', async () => {
		renderStackWindow();
		await expect
			.element(queryMoveTrigger(nestedFloatIds.stackFirst))
			.toHaveAttribute('aria-pressed', 'false');

		await startWindowMove(
			nestedFloatIds.stackFirst,
			`Swap ${STACK_LABEL} with ${floatIds.baseLeft}`
		);

		await expect
			.element(queryMoveTrigger(nestedFloatIds.stackFirst))
			.toHaveAttribute('aria-pressed', 'true');
	});

	it('announces the whole stack of the window as moving', async () => {
		renderStackWindow();

		await startWindowMove(
			nestedFloatIds.stackFirst,
			`Swap ${STACK_LABEL} with ${floatIds.baseLeft}`
		);

		expect(readAnnouncement()).toContain(`Moving ${STACK_LABEL}.`);
	});

	it('docks the stack whole, leaving no window', async () => {
		const component = renderStackWindow();
		await startWindowMove(
			nestedFloatIds.stackFirst,
			`Swap ${STACK_LABEL} with ${floatIds.baseLeft}`
		);

		await focusButton(`Swap ${STACK_LABEL} with ${floatIds.baseRight}`);
		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.poll(() => component.readLayout()?.type).toBe('split');
		expect(component.readLayout()).toEqual({
			type: 'split',
			id: floatIds.base,
			direction: 'row',
			ratio: 0.5,
			first: buildPane(floatIds.baseLeft, floatIds.baseLeft),
			second: {
				type: 'split',
				id: expect.any(String),
				direction: 'row',
				ratio: 0.5,
				first: buildPane(floatIds.baseRight, floatIds.baseRight),
				second: {
					type: 'stack',
					id: 'nested-stack',
					panes: [
						buildPane(nestedFloatIds.stackFirst, nestedFloatIds.stackFirst),
						buildPane(nestedFloatIds.stackSecond, nestedFloatIds.stackSecond)
					],
					activeId: nestedFloatIds.stackFirst
				}
			}
		});

		expect(readAnnouncement()).toBe(`Docked ${STACK_LABEL} right of ${floatIds.baseRight}.`);
	});
});

describe('FloatKeyboard: move-mode navigation per layer', () => {
	beforeEach(() => commands.mouseMove('html', OUTSIDE_EVERY_FIXTURE));

	it('keeps an arrow from a base pane out of the windows it points at', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseRight);
		await focusButton(`Place ${floatIds.baseRight} right of ${floatIds.baseLeft}`);

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(queryButton(`Place ${floatIds.baseRight} right of ${floatIds.baseLeft}`))
			.toHaveFocus();
	});

	it('moves between the panes of a window and never into another window', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseLeft);
		await focusButton(`Place ${floatIds.baseLeft} right of ${nestedFloatIds.splitFirst}`);

		await userEvent.keyboard('{ArrowRight}');
		await expect
			.element(queryButton(`Place ${floatIds.baseLeft} left of ${nestedFloatIds.splitSecond}`))
			.toHaveFocus();

		await focusButton(`Place ${floatIds.baseLeft} below ${nestedFloatIds.splitSecond}`);

		await userEvent.keyboard('{ArrowDown}');

		await expect
			.element(queryButton(`Place ${floatIds.baseLeft} below ${nestedFloatIds.splitSecond}`))
			.toHaveFocus();
	});

	it('keeps an arrow that finds no destination from scrolling the page', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseRight);
		await focusButton(`Place ${floatIds.baseRight} right of ${floatIds.baseLeft}`);
		const prevented = recordDefaultPrevented();

		await userEvent.keyboard('{ArrowRight}');

		expect(prevented).toEqual([true]);
	});

	it('keeps an arrow from the moving pane that finds no neighbor from scrolling the page', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseLeft);
		const prevented = recordDefaultPrevented();

		await userEvent.keyboard('{ArrowLeft}');

		expect(prevented).toEqual([true]);
	});

	it('crosses to each window in DOM order with F6, then wraps to the base', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseLeft);
		const prevented = recordDefaultPrevented();

		await userEvent.keyboard('{F6}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${nestedFloatIds.splitFirst}`))
			.toHaveFocus();

		await userEvent.keyboard('{F6}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${nestedFloatIds.stackFirst}`))
			.toHaveFocus();

		await userEvent.keyboard('{F6}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${floatIds.baseRight}`))
			.toHaveFocus();

		expect(prevented).toEqual([true, true, true]);
	});

	it('crosses the layers in reverse with Shift+F6', async () => {
		renderLayers();
		await startMoveWithKeyboard(floatIds.baseLeft);

		await userEvent.keyboard('{Shift>}{F6}{/Shift}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${nestedFloatIds.stackFirst}`))
			.toHaveFocus();

		await userEvent.keyboard('{Shift>}{F6}{/Shift}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${nestedFloatIds.splitFirst}`))
			.toHaveFocus();

		await userEvent.keyboard('{Shift>}{F6}{/Shift}');
		await expect
			.element(queryButton(`Swap ${floatIds.baseLeft} with ${floatIds.baseRight}`))
			.toHaveFocus();
	});

	it('leaves F6 to the browser outside move mode', async () => {
		renderLayers();
		queryMoveTrigger(floatIds.baseLeft).element().focus();
		const prevented = recordDefaultPrevented();

		await userEvent.keyboard('{F6}');

		expect(prevented).toEqual([false]);
		await expect.element(page.getByPanesInMoveMode()).not.toBeInTheDocument();
	});
});

describe('FloatKeyboard: starting a move by keyboard', () => {
	it('lets an arrow step through a base destination at once when the window holds none', async () => {
		renderStackWindow();
		await startStackWindowMove();

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(queryButton(`Place ${STACK_LABEL} right of ${floatIds.baseLeft}`))
			.toHaveFocus();
	});

	it('selects the region the arrow reaches in that base destination', async () => {
		renderStackWindow();
		await startStackWindowMove();

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(queryDestination(`Move ${STACK_LABEL} to ${floatIds.baseLeft}`))
			.toHaveAttribute('data-move-target', 'right');
	});

	it('docks the window beside the first base pane with an arrow and Enter', async () => {
		const component = renderStackWindow();
		await startStackWindowMove();

		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.poll(() => component.readLayout()?.type).toBe('split');
		expect(component.readLayout()).toEqual({
			type: 'split',
			id: floatIds.base,
			direction: 'row',
			ratio: 0.5,
			first: {
				type: 'split',
				id: expect.any(String),
				direction: 'row',
				ratio: 0.5,
				first: buildPane(floatIds.baseLeft, floatIds.baseLeft),
				second: {
					type: 'stack',
					id: 'nested-stack',
					panes: [
						buildPane(nestedFloatIds.stackFirst, nestedFloatIds.stackFirst),
						buildPane(nestedFloatIds.stackSecond, nestedFloatIds.stackSecond)
					],
					activeId: nestedFloatIds.stackFirst
				}
			},
			second: buildPane(floatIds.baseRight, floatIds.baseRight)
		});
	});

	it('lands on the first base destination when the move starts in the first of two windows', async () => {
		renderWindows();
		queryMoveTrigger(floatIds.paneA).element().focus();

		await userEvent.keyboard('{Enter}');

		await expect
			.element(queryButton(`Swap ${floatIds.paneA} with ${floatIds.baseLeft}`))
			.toHaveFocus();
	});

	it('keeps focus on a moving docked pane whose layer holds no destination', async () => {
		renderWindows({
			layout: {
				type: 'float',
				id: floatIds.float,
				base: buildPane(floatIds.baseLeft, floatIds.baseLeft),
				floats: [
					{ id: floatIds.entryA, rect: OTHER, content: buildPane(floatIds.paneA, floatIds.paneA) }
				]
			}
		});

		await startMoveWithKeyboard(floatIds.baseLeft);

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(page.getByMovingPane()).toHaveFocus();
	});

	it('keeps focus on a moving window pane whose window holds a destination', async () => {
		renderWindows({ layout: createNestedFloatLayout() });
		await startMoveWithKeyboard(nestedFloatIds.splitFirst);

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(
				queryButton(`Place ${nestedFloatIds.splitFirst} left of ${nestedFloatIds.splitSecond}`)
			)
			.toHaveFocus();
	});
});
