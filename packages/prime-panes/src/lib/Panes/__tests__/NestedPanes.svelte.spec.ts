import { describe, expect, it, onTestFinished } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';

import { queryMoveTrigger } from '../../../../test/locators.ts';
import NestedPanes from '../../../../test/fixtures/NestedPanes.svelte';

const CENTER = { x: '50%', y: '50%' } as const;
const PLAIN_AREA = { x: '50%', y: '30%' } as const;
const OUTER_B_AREA = { x: '50%', y: '50%' } as const;

function queryOuterRoot() {
	return page.getByTestId('outer-root');
}

function queryInnerRoot() {
	return page.getByTestId('inner-root');
}

function queryPaneContent(id: string) {
	return page.getByPaneContent(id);
}

function queryStatus(rootTestId: string) {
	return page.getByRootStatus(rootTestId);
}

function readStatusText(rootTestId: string) {
	return queryStatus(rootTestId).element().textContent;
}

async function pressAndMoveTo(
	from: { selector: string },
	fromAt: { x: number | `${number}%`; y: number | `${number}%` },
	to: { selector: string },
	toAt: { x: number | `${number}%`; y: number | `${number}%` }
) {
	onTestFinished(() => commands.mouseUp());
	await commands.mouseMove(from.selector, fromAt);
	await commands.mouseDown();
	await commands.mouseMove(to.selector, toAt);
}

async function startMoveModeWithKeyboard(id: string) {
	queryMoveTrigger(id).element().focus();
	await userEvent.keyboard('{Enter}');
}

describe('nested Panes roots: drag isolation', () => {
	it('keeps data-dragging off the outer root while an inner trigger drags', async () => {
		render(NestedPanes);

		await pressAndMoveTo(queryMoveTrigger('inner-a'), CENTER, queryPaneContent('inner-b'), CENTER);

		await expect.element(queryInnerRoot()).toHaveAttribute('data-dragging');
		await expect.element(queryOuterRoot()).not.toHaveAttribute('data-dragging');
	});

	it('swaps the inner slots when an inner trigger drag drops on the center of another inner pane', async () => {
		const { component } = render(NestedPanes);
		await pressAndMoveTo(queryMoveTrigger('inner-a'), CENTER, queryPaneContent('inner-b'), CENTER);

		await commands.mouseUp();

		await expect
			.poll(() => component.readInnerLayout())
			.toMatchObject({ first: { id: 'inner-stack' }, second: { id: 'inner-a' } });
	});

	it('leaves the outer layout unchanged when an inner trigger drag drops on another inner pane', async () => {
		const { component } = render(NestedPanes);
		const outerBefore = component.readOuterLayout();
		await pressAndMoveTo(queryMoveTrigger('inner-a'), CENTER, queryPaneContent('inner-b'), CENTER);

		await commands.mouseUp();

		await expect
			.poll(() => component.readInnerLayout(), { message: 'the inner drop landed' })
			.toMatchObject({ first: { id: 'inner-stack' }, second: { id: 'inner-a' } });
		expect(component.readOuterLayout()).toEqual(outerBefore);
	});

	it('keeps data-dragging off the outer root when a press and move starts on an inner pane plain area', async () => {
		render(NestedPanes);

		await pressAndMoveTo(
			queryPaneContent('inner-a'),
			PLAIN_AREA,
			queryPaneContent('outer-b'),
			OUTER_B_AREA
		);

		await expect.element(queryOuterRoot()).not.toHaveAttribute('data-dragging');
	});

	it('leaves the outer layout unchanged when a press on an inner pane plain area is released over another outer pane', async () => {
		const { component } = render(NestedPanes);
		const outerBefore = component.readOuterLayout();

		await pressAndMoveTo(
			queryPaneContent('inner-a'),
			PLAIN_AREA,
			queryPaneContent('outer-b'),
			OUTER_B_AREA
		);

		await commands.mouseUp();

		expect(component.readOuterLayout()).toEqual(outerBefore);
	});

	it('keeps data-dragging off the inner root while the outer pane holding it drags', async () => {
		render(NestedPanes);

		await pressAndMoveTo(
			queryMoveTrigger('outer-a'),
			CENTER,
			queryPaneContent('outer-b'),
			OUTER_B_AREA
		);

		await expect.element(queryOuterRoot()).toHaveAttribute('data-dragging');
		await expect.element(queryInnerRoot()).not.toHaveAttribute('data-dragging');
	});

	it('leaves the inner layout unchanged when the outer pane holding it drops on another outer pane', async () => {
		const { component } = render(NestedPanes);
		const innerBefore = component.readInnerLayout();
		await pressAndMoveTo(
			queryMoveTrigger('outer-a'),
			CENTER,
			queryPaneContent('outer-b'),
			OUTER_B_AREA
		);

		await commands.mouseUp();

		await expect
			.poll(() => component.readOuterLayout(), { message: 'the outer drop landed' })
			.toMatchObject({ first: { id: 'outer-b' } });
		expect(component.readInnerLayout()).toEqual(innerBefore);
	});
});

describe('nested Panes roots: focus isolation', () => {
	it('ends outer move mode when a click moves focus to an inner control', async () => {
		render(NestedPanes);
		await startMoveModeWithKeyboard('outer-a');
		await expect.element(queryOuterRoot()).toHaveAttribute('data-move-mode');

		await userEvent.click(queryMoveTrigger('inner-a'));

		await expect.element(queryOuterRoot()).not.toHaveAttribute('data-move-mode');
	});

	it('ends outer move mode when focus moves into the inner root', async () => {
		render(NestedPanes);
		await startMoveModeWithKeyboard('outer-a');
		await expect.element(queryOuterRoot()).toHaveAttribute('data-move-mode');

		queryMoveTrigger('inner-a').element().focus();

		await expect.element(queryOuterRoot()).not.toHaveAttribute('data-move-mode');
	});
});

describe('nested Panes roots: move mode isolation', () => {
	it('keeps data-move-mode off the outer root during inner move mode', async () => {
		render(NestedPanes);

		await startMoveModeWithKeyboard('inner-a');

		await expect.element(queryInnerRoot()).toHaveAttribute('data-move-mode');
		await expect.element(queryOuterRoot()).not.toHaveAttribute('data-move-mode');
	});

	it('keeps data-move-mode off the inner root during outer move mode', async () => {
		render(NestedPanes);

		await startMoveModeWithKeyboard('outer-b');

		await expect.element(queryOuterRoot()).toHaveAttribute('data-move-mode');
		await expect.element(queryInnerRoot()).not.toHaveAttribute('data-move-mode');
	});
});

describe('nested Panes roots: announcements', () => {
	it('announces a move completed in the inner root in the inner status only', async () => {
		const { component } = render(NestedPanes);
		const innerBefore = component.readInnerLayout();
		const outerStatusBefore = readStatusText('outer-root');
		await startMoveModeWithKeyboard('inner-a');
		await userEvent.keyboard('{Tab}{Tab}');

		await userEvent.keyboard('{Enter}');

		await expect.poll(() => component.readInnerLayout()).not.toEqual(innerBefore);
		expect(readStatusText('inner-root')).toBe('inner-a swapped with inner-b.');
		expect(readStatusText('outer-root')).toBe(outerStatusBefore);
	});
});
