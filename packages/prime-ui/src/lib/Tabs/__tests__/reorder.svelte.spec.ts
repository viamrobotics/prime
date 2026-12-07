import { tick } from 'svelte';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import { waitForTimers } from '../../../../test/waits.ts';
import ClosableTabs from './fixtures/ClosableTabs.svelte';
import ControlledReorderTabs from './fixtures/ControlledReorderTabs.svelte';
import MoveControlTabs from './fixtures/MoveControlTabs.svelte';
import MovePartTabs from './fixtures/MovePartTabs.svelte';
import ReorderTabs from './fixtures/ReorderTabs.svelte';

const MOVE_RIGHT = '{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}';

const MOVE_LEFT = '{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}';

const KEYSHORTCUTS = 'Alt+Shift+ArrowLeft Alt+Shift+ArrowRight';

const MOUSE: Pointer = { pointerId: 1, pointerType: 'mouse' };

const TOUCH: Pointer = { pointerId: 2, pointerType: 'touch' };

const TRAVEL_PX = 10;

const GHOST_OFFSET_PX = 12;

const PAST_HOLD_MS = 300;

const INSIDE_EDGE_ZONE_PX = 4;

interface Point {
	x: number;
	y: number;
}

interface Pointer {
	pointerId: number;
	pointerType: 'mouse' | 'touch';
}

function queryTab(name: string) {
	return page.getByRole('tab', { name, exact: true });
}

function queryAllTabs() {
	return page.getByRole('tab').elements();
}

function queryAnnouncer() {
	return page.getByRole('status');
}

function readOrder() {
	return page.getByTestId('order').element().textContent;
}

function focusTab(name: string) {
	(queryTab(name).element() as HTMLElement).focus();
}

function dispatchPointer(type: string, target: EventTarget, point: Point, pointer = MOUSE) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			clientX: point.x,
			clientY: point.y,
			button: 0,
			buttons: type === 'pointerup' ? 0 : 1,
			isPrimary: true,
			...pointer
		})
	);
}

function measureCenter(element: Element): Point {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function measurePastEnd(name: string): Point {
	const rect = queryTab(name).element().getBoundingClientRect();
	return { x: rect.right + 1, y: rect.top + rect.height / 2 };
}

function measureBeforeStart(name: string): Point {
	const rect = queryTab(name).element().getBoundingClientRect();
	return { x: rect.left - 1, y: rect.top + rect.height / 2 };
}

function queryGhost() {
	return document.querySelector<HTMLElement>('[data-tab-ghost]');
}

function queryChip() {
	return document.querySelector<HTMLElement>('[data-tab-landing]');
}

function readStripLabels() {
	return [...page.getByRole('tablist').element().children]
		.filter((element) => !element.hasAttribute('hidden'))
		.map((element) => element.textContent?.trim());
}

function wait(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function press(element: Element, pointer = MOUSE) {
	const start = measureCenter(element);
	dispatchPointer('pointerdown', element, start, pointer);
	return start;
}

function travel(element: Element, start: Point, pointer = MOUSE) {
	dispatchPointer('pointermove', element, { x: start.x + TRAVEL_PX, y: start.y }, pointer);
}

function queryClosableTab(name: string) {
	return page.getByRole('tab', { name: new RegExp(`^${name}`) });
}

function queryTabCloseButton(name: string) {
	return queryClosableTab(name).element().querySelector<HTMLButtonElement>('[data-tab-close]')!;
}

async function lift(name: string, element = queryTab(name).element()) {
	travel(element, press(element));
	await expect.poll(queryGhost).not.toBeNull();
	return element;
}

function drop(source: Element, point: Point, pointer = MOUSE) {
	dispatchPointer('pointermove', document.body, point, pointer);
	dispatchPointer('pointerup', document.body, point, pointer);
	source.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

async function expectNoDrag(element: Element) {
	await tick();
	expect(queryGhost()).toBeNull();
	expect(element.hasAttribute('hidden'), 'the pressed tab stays in the strip').toBe(false);
}

function collectUnboundWarnings(calls: unknown[][]) {
	return calls.filter(([message]) => String(message).startsWith('prime-ui: Tabs.List is'));
}

function queryControl(name: string) {
	return page.getByRole('button', { name, exact: true });
}

function queryControlElement(name: string) {
	return queryControl(name).element() as HTMLButtonElement;
}

function readDisabledStates(names: string[]) {
	return names.map((name) => queryControlElement(name).disabled);
}

describe('Tabs.List reorderable: Alt+Shift+Arrow on a focused tab', () => {
	it('moves the tab one place right and writes the bound order', async () => {
		render(ReorderTabs);
		focusTab('Overview');

		await userEvent.keyboard(MOVE_RIGHT);

		await expect.poll(readOrder).toBe('usage,overview,api');
		expect(queryAllTabs().map((element) => element.textContent?.trim())).toEqual([
			'Usage',
			'Overview',
			'API'
		]);
	});

	it('moves the tab one place left and writes the bound order', async () => {
		render(ReorderTabs);
		focusTab('API reference');

		await userEvent.keyboard(MOVE_LEFT);

		await expect.poll(readOrder).toBe('overview,api,usage');
	});

	it('keeps focus on the moved tab across repeated presses', async () => {
		render(ReorderTabs);
		focusTab('Overview');

		await userEvent.keyboard(MOVE_RIGHT);
		await expect.element(queryTab('Overview')).toHaveFocus();
		await userEvent.keyboard(MOVE_RIGHT);

		await expect.poll(readOrder).toBe('usage,api,overview');
		await expect.element(queryTab('Overview')).toHaveFocus();
	});

	it.each([
		{ name: 'Overview', keys: MOVE_RIGHT, message: 'Overview moved to position 2 of 3.' },
		{ name: 'API reference', keys: MOVE_LEFT, message: 'API reference moved to position 2 of 3.' }
	])('announces $name by its text or aria-label', async ({ name, keys, message }) => {
		render(ReorderTabs);
		focusTab(name);

		await userEvent.keyboard(keys);

		await expect.element(queryAnnouncer()).toHaveTextContent(message);
	});

	it('renders the status region after the tablist, outside it', () => {
		render(ReorderTabs);

		const status = queryAnnouncer().element();
		expect(status.closest('[role="tablist"]')).toBeNull();
		expect(status.previousElementSibling?.getAttribute('role')).toBe('tablist');
	});

	it('announces a repeated message again', async () => {
		render(ReorderTabs);
		focusTab('Overview');
		await userEvent.keyboard(MOVE_RIGHT);
		await expect.element(queryAnnouncer()).toHaveTextContent('Overview moved to position 2 of 3.');

		await page.getByRole('button', { name: 'Reset order' }).click();
		await expect.poll(readOrder).toBe('overview,usage,api');
		const mutations: MutationRecord[] = [];
		const observer = new MutationObserver((records) => mutations.push(...records));
		observer.observe(queryAnnouncer().element(), {
			characterData: true,
			childList: true,
			subtree: true
		});

		focusTab('Overview');
		await userEvent.keyboard(MOVE_RIGHT);

		await expect.poll(() => mutations.length).toBeGreaterThan(0);
		observer.disconnect();
		await expect.element(queryAnnouncer()).toHaveTextContent('Overview moved to position 2 of 3.');
	});

	it.each([
		{ name: 'Overview', keys: MOVE_LEFT },
		{ name: 'API reference', keys: MOVE_RIGHT }
	])('does nothing when $name would move past the end', async ({ name, keys }) => {
		render(ReorderTabs);
		focusTab(name);

		await userEvent.keyboard(keys);

		expect(readOrder()).toBe('overview,usage,api');
		await expect.element(queryTab(name)).toHaveFocus();
		expect(queryAnnouncer().element().textContent).toBe('');
	});

	it.each([
		{ accept: true, expected: 'overview,api,usage', message: 'Usage moved to position 3 of 3.' },
		{ accept: false, expected: 'overview,usage,api', message: '' }
	])(
		'function binding with accept=$accept writes $expected',
		async ({ accept, expected, message }) => {
			render(ControlledReorderTabs, { props: { accept } });
			focusTab('Usage');

			await userEvent.keyboard(MOVE_RIGHT);

			await expect.poll(readOrder).toBe(expected);
			await expect.element(queryTab('Usage')).toHaveFocus();
			await expect.poll(() => queryAnnouncer().element().textContent).toBe(message);
		}
	);

	it('does not move a disabled tab', async () => {
		render(ReorderTabs, { props: { disabledTab: 'usage' } });
		focusTab('Usage');

		await userEvent.keyboard(MOVE_RIGHT);

		expect(readOrder()).toBe('overview,usage,api');
		expect(queryAnnouncer().element().textContent).toBe('');
	});

	it('moves a tab past a disabled one', async () => {
		render(ReorderTabs, { props: { disabledTab: 'usage' } });
		focusTab('Overview');

		await userEvent.keyboard(MOVE_RIGHT);

		await expect.poll(readOrder).toBe('usage,overview,api');
	});

	it('marks only movable tabs with aria-keyshortcuts', () => {
		render(ReorderTabs, { props: { disabledTab: 'usage' } });

		expect(queryAllTabs().map((element) => element.getAttribute('aria-keyshortcuts'))).toEqual([
			KEYSHORTCUTS,
			null,
			KEYSHORTCUTS
		]);
	});

	it('keeps the selected tab selected and its panel mounted through a move', async () => {
		render(ReorderTabs);
		const panel = page.getByRole('tabpanel').element();
		focusTab('Overview');

		await userEvent.keyboard(MOVE_RIGHT);
		await userEvent.keyboard(MOVE_RIGHT);

		await expect.poll(readOrder).toBe('usage,api,overview');
		await expect.element(queryTab('Overview')).toHaveAttribute('aria-selected', 'true');
		expect(page.getByTestId('owner').element().textContent).toBe('overview');
		expect(page.getByRole('tabpanel').element()).toBe(panel);
		expect(panel.textContent?.trim()).toBe('Overview panel');
	});
});

describe('Tabs.List reorderable: dragging a tab', () => {
	it('drops a tab forward and back and writes the bound order', async () => {
		render(ReorderTabs);

		const overview = await lift('Overview');
		drop(overview, measurePastEnd('API reference'));
		await expect
			.poll(readOrder, { message: 'the first drop moves forward' })
			.toBe('usage,api,overview');

		await expect
			.element(queryAnnouncer(), { message: 'the first drop announces' })
			.toHaveTextContent('Overview moved to position 3 of 3.');

		await lift('Overview');
		drop(overview, measureBeforeStart('Usage'));
		await expect
			.poll(readOrder, { message: 'the second drop moves back' })
			.toBe('overview,usage,api');

		await expect
			.element(queryAnnouncer(), { message: 'the second drop announces' })
			.toHaveTextContent('Overview moved to position 1 of 3.');
	});

	it('ghosts the visible label, not the aria-label', async () => {
		render(ReorderTabs);

		await lift('API reference');

		expect(queryGhost()?.textContent?.trim()).toBe('API');
	});

	it('takes the lifted tab out of the strip', async () => {
		render(ReorderTabs);

		const usage = await lift('Usage');

		expect(usage).not.toBeVisible();
	});

	it('hides the ghost from assistive technology', async () => {
		render(ReorderTabs);

		await lift('Usage');

		expect(queryGhost()?.getAttribute('aria-hidden')).toBe('true');
	});

	it('holds the lifted tab slot with a landing chip carrying its label', async () => {
		render(ReorderTabs);

		await lift('Usage');

		await expect.poll(readStripLabels).toEqual(['Overview', 'Usage', 'API']);
	});

	it('hides the landing chip from assistive technology', async () => {
		render(ReorderTabs);

		await lift('Usage');

		expect(queryChip()?.getAttribute('aria-hidden')).toBe('true');
	});

	it('moves the landing chip to the slot under the pointer', async () => {
		render(ReorderTabs);
		await lift('Usage');

		dispatchPointer('pointermove', document.body, measurePastEnd('API reference'));

		await expect.poll(readStripLabels).toEqual(['Overview', 'API', 'Usage']);
	});

	it('draws the ghost offset below and right of the pointer', async () => {
		render(ReorderTabs);
		await lift('Usage');
		const end = measurePastEnd('API reference');

		dispatchPointer('pointermove', document.body, end);
		await tick();

		const ghostRect = queryGhost()?.getBoundingClientRect();
		expect(ghostRect?.left).toBeCloseTo(end.x + GHOST_OFFSET_PX, 0);
		expect(ghostRect?.top).toBeCloseTo(end.y + GHOST_OFFSET_PX, 0);
	});

	it('removes the ghost and the landing chip on a drop', async () => {
		render(ReorderTabs);
		const usage = await lift('Usage');

		drop(usage, measurePastEnd('API reference'));

		await expect.poll(readOrder).toBe('overview,api,usage');
		expect(queryChip()).toBeNull();
		expect(queryGhost()).toBeNull();
	});

	it('draws the file-style landing slot as a full-height cell with the separator on its right', async () => {
		render(ReorderTabs, { props: { variant: 'file' } });

		const usage = await lift('Usage');
		const slot = queryChip() as HTMLElement;
		const neighbor = queryTab('Overview').element();

		expect(getComputedStyle(slot).borderRightWidth).toBe('1px');
		expect(getComputedStyle(slot).borderRightColor).toBe(
			getComputedStyle(neighbor).borderRightColor
		);

		expect(slot.getBoundingClientRect().height).toBe(neighbor.getBoundingClientRect().height);

		drop(usage, measureCenter(slot));
	});

	it('swallows the click that follows a drop', async () => {
		render(ReorderTabs);
		const usage = await lift('Usage');

		drop(usage, measurePastEnd('API reference'));

		await expect.poll(readOrder).toBe('overview,api,usage');
		expect(page.getByTestId('owner').element().textContent).toBe('overview');
	});

	it('lets a later click through after a drop', async () => {
		render(ReorderTabs);
		const usage = await lift('Usage');
		drop(usage, measurePastEnd('API reference'));
		await expect.poll(readOrder).toBe('overview,api,usage');

		await page.getByRole('button', { name: 'Reset order' }).click();

		await expect.poll(readOrder).toBe('overview,usage,api');
	});

	it('keeps the selected tab selected and its panel shown and mounted through a drag', async () => {
		render(ReorderTabs);
		const panel = page.getByRole('tabpanel').element();

		const overview = await lift('Overview');
		await tick();
		expect(page.getByRole('tabpanel').element(), 'the panel stays mounted while lifted').toBe(
			panel
		);

		drop(overview, measurePastEnd('API reference'));

		await expect.poll(readOrder).toBe('usage,api,overview');
		await expect.element(queryTab('Overview')).toHaveAttribute('aria-selected', 'true');
		expect(page.getByTestId('owner').element().textContent).toBe('overview');
		expect(page.getByRole('tabpanel').element()).toBe(panel);
		expect(panel.textContent?.trim()).toBe('Overview panel');
	});

	it('writes nothing for a drop at the original slot', async () => {
		render(ReorderTabs);

		const usage = await lift('Usage');
		drop(usage, measureCenter(queryChip() as HTMLElement));
		await expect.poll(queryGhost).toBeNull();
		await tick();

		expect(readOrder()).toBe('overview,usage,api');
		expect(queryAnnouncer().element().textContent).toBe('');
		expect(readStripLabels()).toEqual(['Overview', 'Usage', 'API']);
	});

	it.each([
		{
			accept: true,
			expected: 'usage,api,overview',
			labels: ['Usage', 'API', 'Overview'],
			message: 'Overview moved to position 3 of 3.'
		},
		{
			accept: false,
			expected: 'overview,usage,api',
			labels: ['Overview', 'Usage', 'API'],
			message: ''
		}
	])(
		'function binding with accept=$accept writes $expected on a drop',
		async ({ accept, expected, labels, message }) => {
			render(ControlledReorderTabs, { props: { accept } });

			const overview = await lift('Overview');
			drop(overview, measurePastEnd('API'));

			await expect.poll(readOrder).toBe(expected);
			await expect.poll(readStripLabels).toEqual(labels);
			await tick();
			expect(queryAnnouncer().element().textContent).toBe(message);
		}
	);

	it('does not lift a disabled tab', async () => {
		render(ReorderTabs, { props: { disabledTab: 'usage' } });
		const usage = queryTab('Usage').element();

		travel(usage, press(usage));

		await expectNoDrag(usage);
		dispatchPointer('pointerup', usage, measureCenter(usage));
	});

	it('drops a tab past a disabled one', async () => {
		render(ReorderTabs, { props: { disabledTab: 'usage' } });
		const overview = await lift('Overview');

		drop(overview, measureBeforeStart('API reference'));

		await expect.poll(readOrder).toBe('usage,overview,api');
	});

	it('ends the drag when the lifted tab is removed', async () => {
		render(ReorderTabs);
		await lift('Usage');

		(page.getByRole('button', { name: 'Remove Usage' }).element() as HTMLElement).click();

		await expect.poll(queryGhost).toBeNull();
		expect(queryChip()).toBeNull();
		dispatchPointer('pointerup', document.body, measureCenter(queryTab('Overview').element()));
		expect(readStripLabels()).toEqual(['Overview', 'API']);
	});

	it('drags another tab after the lifted one is removed', async () => {
		render(ReorderTabs);
		await lift('Usage');
		(page.getByRole('button', { name: 'Remove Usage' }).element() as HTMLElement).click();
		await expect.poll(queryGhost).toBeNull();
		dispatchPointer('pointerup', document.body, measureCenter(queryTab('Overview').element()));

		const overview = await lift('Overview');
		drop(overview, measurePastEnd('API reference'));

		await expect.poll(readOrder).toBe('api,overview');
	});

	it.each([
		{ cause: 'Escape', end: () => userEvent.keyboard('{Escape}') },
		{
			cause: 'pointercancel',
			end: () => dispatchPointer('pointercancel', document.body, { x: 0, y: 0 })
		},
		{ cause: 'window blur', end: () => window.dispatchEvent(new FocusEvent('blur')) }
	])('cancels on $cause with no write', async ({ end }) => {
		render(ReorderTabs);
		const overview = await lift('Overview');
		const target = measurePastEnd('API reference');
		dispatchPointer('pointermove', document.body, target);

		await end();

		await expect.poll(queryGhost).toBeNull();
		expect(queryChip()).toBeNull();
		drop(overview, target);
		await tick();
		expect(readOrder()).toBe('overview,usage,api');
		expect(readStripLabels()).toEqual(['Overview', 'Usage', 'API']);
	});

	it('keeps the Escape that cancels a drag from reaching the page', async () => {
		render(ReorderTabs);
		const keys: string[] = [];
		const controller = new AbortController();
		onTestFinished(() => controller.abort());
		document.addEventListener('keydown', (event) => keys.push(event.key), {
			signal: controller.signal
		});

		await lift('Overview');

		await userEvent.keyboard('{Escape}');

		await expect.poll(queryGhost).toBeNull();
		expect(keys).toEqual([]);
	});

	it('lets Escape through during a press that never became a drag', async () => {
		render(ReorderTabs);
		const keys: string[] = [];
		const controller = new AbortController();
		onTestFinished(() => controller.abort());
		document.addEventListener('keydown', (event) => keys.push(event.key), {
			signal: controller.signal
		});

		const overview = queryTab('Overview').element();
		const start = press(overview);

		await userEvent.keyboard('{Escape}');
		travel(overview, start);

		expect(keys).toEqual(['Escape']);
		await expectNoDrag(overview);
		dispatchPointer('pointerup', overview, start);
	});

	it('starts no drag from a press on a nested close button', async () => {
		render(ClosableTabs, { props: { reorderable: true } });
		const close = queryTabCloseButton('Usage');
		const usage = queryClosableTab('Usage').element();

		const start = press(close);
		travel(close, start);

		await expectNoDrag(usage);
		dispatchPointer('pointerup', close, start);
	});

	it('lets a nested close button close its tab after a press that travels', async () => {
		render(ClosableTabs, { props: { reorderable: true } });
		const close = queryTabCloseButton('Usage');
		const start = press(close);
		travel(close, start);
		dispatchPointer('pointerup', close, start);

		close.click();

		await expect.element(queryClosableTab('Usage')).not.toBeInTheDocument();
	});

	it('selects a tab pressed with no travel', async () => {
		render(ReorderTabs);

		await userEvent.click(queryTab('Usage'));

		await expect.element(queryTab('Usage')).toHaveAttribute('aria-selected', 'true');
		expect(queryGhost()).toBeNull();
		expect(readOrder()).toBe('overview,usage,api');
	});

	it('scrolls the strip while the pointer holds near its end', async () => {
		render(ClosableTabs, {
			props: { reorderable: true, variant: 'file', extraTabCount: 8, width: '240px' }
		});

		const list = page.getByRole('tablist').element();
		expect(list.scrollLeft, 'the strip starts unscrolled').toBe(0);

		await lift('Overview', queryClosableTab('Overview').element());
		const { right, top, height } = list.getBoundingClientRect();
		const nearEnd = { x: right - INSIDE_EDGE_ZONE_PX, y: top + height / 2 };
		dispatchPointer('pointermove', document.body, nearEnd);

		await expect.poll(() => list.scrollLeft).toBeGreaterThan(0);
		await userEvent.keyboard('{Escape}');
		dispatchPointer('pointerup', document.body, nearEnd);
	});

	it('abandons a touch that travels before the hold', async () => {
		render(ReorderTabs);
		const usage = queryTab('Usage').element();

		travel(usage, press(usage, TOUCH), TOUCH);
		await wait(PAST_HOLD_MS);
		travel(usage, { x: measureCenter(usage).x + TRAVEL_PX, y: measureCenter(usage).y }, TOUCH);

		await expectNoDrag(usage);
		dispatchPointer('pointerup', usage, measureCenter(usage), TOUCH);
	});

	it('blocks touch scrolling only once the hold arms the press', async () => {
		render(ReorderTabs);
		const usage = queryTab('Usage').element();
		const early = new TouchEvent('touchmove', { bubbles: true, cancelable: true });
		const armed = new TouchEvent('touchmove', { bubbles: true, cancelable: true });

		press(usage, TOUCH);
		usage.dispatchEvent(early);
		await wait(PAST_HOLD_MS);
		usage.dispatchEvent(armed);

		expect(
			[early.defaultPrevented, armed.defaultPrevented],
			'touchmove canceled [before, after] the hold'
		).toEqual([false, true]);

		dispatchPointer('pointerup', usage, measureCenter(usage), TOUCH);
	});

	it('drags a touch held past the hold', async () => {
		render(ReorderTabs);
		const usage = queryTab('Usage').element();
		const start = press(usage, TOUCH);
		await wait(PAST_HOLD_MS);

		travel(usage, start, TOUCH);

		await expect.poll(queryGhost).not.toBeNull();
		drop(usage, measurePastEnd('API reference'), TOUCH);
		await expect.poll(readOrder).toBe('overview,api,usage');
	});
});

describe('Tabs.List without bind:order', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('warns once in development that a reorderable list has no bound order', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		render(MoveControlTabs, { props: { isUnbound: true } });
		await waitForTimers();

		expect(collectUnboundWarnings(warn.mock.calls)).toEqual([
			[
				'prime-ui: Tabs.List is reorderable without bind:order. Bind order and render the triggers from it in a keyed {#each}, or the strip never shows a move or a close.'
			]
		]);
	});

	it('does not warn when the order is bound', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		render(ReorderTabs);
		await waitForTimers();

		expect(collectUnboundWarnings(warn.mock.calls)).toEqual([]);
	});
});

describe('Tabs.List without reorderable', () => {
	it('starts no drag on a press that travels', async () => {
		render(ReorderTabs, { props: { reorderable: false } });
		const overview = queryTab('Overview').element();

		const start = press(overview);
		travel(overview, start);
		await expectNoDrag(overview);
		drop(overview, measurePastEnd('API reference'));

		await tick();
		expect(readOrder()).toBe('overview,usage,api');
		expect(queryChip()).toBeNull();
	});

	it('moves nothing on the chord', async () => {
		render(ReorderTabs, { props: { reorderable: false } });
		focusTab('Overview');

		await userEvent.keyboard(MOVE_RIGHT);

		expect(readOrder()).toBe('overview,usage,api');
	});

	it('marks no tab with aria-keyshortcuts', () => {
		render(ReorderTabs, { props: { reorderable: false } });

		expect(queryAllTabs().map((element) => element.getAttribute('aria-keyshortcuts'))).toEqual([
			null,
			null,
			null
		]);
	});

	it('renders no status region', () => {
		render(ReorderTabs, { props: { reorderable: false } });

		expect(document.querySelector('[role="status"]')).toBeNull();
	});
});

describe('Tabs.Trigger move controls', () => {
	it('moves the tab one place', async () => {
		render(MoveControlTabs);

		await userEvent.click(queryControl('Move Overview right'));

		expect(readOrder()).toBe('usage,overview,api');
	});

	it('announces the move as a key does', async () => {
		render(MoveControlTabs);

		await userEvent.click(queryControl('Move Overview right'));

		await expect.element(queryAnnouncer()).toHaveTextContent('Overview moved to position 2 of 3.');
	});

	it('focuses the moved tab', async () => {
		render(MoveControlTabs);

		await userEvent.click(queryControl('Move Overview right'));

		await expect.poll(() => document.activeElement).toBe(queryTab('Overview').element());
	});

	it('steps past a disabled tab', async () => {
		render(MoveControlTabs, { props: { disabledTab: 'usage' } });

		await userEvent.click(queryControl('Move Overview right'));

		expect(readOrder()).toBe('usage,overview,api');
	});

	it('disables the buttons at each end', () => {
		render(MoveControlTabs);

		expect(
			readDisabledStates([
				'Move Overview left',
				'Move Overview right',
				'Move API left',
				'Move API right'
			]),
			'disabled for [first left, first right, last left, last right]'
		).toEqual([true, false, false, true]);
	});

	it('disables both buttons on a disabled tab', () => {
		render(MoveControlTabs, { props: { disabledTab: 'usage' } });

		expect(
			readDisabledStates(['Move Usage left', 'Move Usage right']),
			'disabled for [left, right] on the disabled tab'
		).toEqual([true, true]);
	});

	it('moves nothing when a disabled tab calls its move functions', async () => {
		render(MoveControlTabs, { props: { disabledTab: 'usage', isIgnoringCanMove: true } });

		queryControlElement('Move Usage right').click();
		await tick();

		expect(readOrder()).toBe('overview,usage,api');
		expect(queryAnnouncer().element().textContent).toBe('');
	});

	it('changes nothing and says nothing when a function binding refuses', async () => {
		render(MoveControlTabs, { props: { isRefusing: true } });

		await userEvent.click(queryControl('Move Overview right'));
		await tick();

		expect(readOrder()).toBe('overview,usage,api');
		expect(queryAnnouncer().element().textContent).toBe('');
	});

	it('starts from registration order with order unbound', async () => {
		render(MoveControlTabs, { props: { isUnbound: true } });

		await userEvent.click(queryControl('Move Usage left'));

		await expect.element(queryAnnouncer()).toHaveTextContent('Usage moved to position 1 of 3.');
	});
});

describe('Tabs.MovePrevious and Tabs.MoveNext', () => {
	it('names each button after its tab and direction', async () => {
		render(MovePartTabs);

		await expect.element(queryControl('Move Overview right')).toBeInTheDocument();
		await expect.element(queryControl('Move API left')).toBeInTheDocument();
	});

	it('moves the tab one place and announces it', async () => {
		render(MovePartTabs);

		await userEvent.click(queryControl('Move Overview right'));

		expect(readOrder()).toBe('usage,overview,api');
		await expect.element(queryAnnouncer()).toHaveTextContent('Overview moved to position 2 of 3.');
	});

	it('disables the buttons at each end', () => {
		render(MovePartTabs);

		expect(
			['Move Overview left', 'Move Overview right', 'Move API left', 'Move API right'].map(
				(name) => queryControlElement(name).disabled
			),
			'disabled for [first left, first right, last left, last right]'
		).toEqual([true, false, false, true]);
	});

	it('stays out of the Tab order, so Tab goes from the selected tab to its panel', async () => {
		render(MovePartTabs);
		focusTab('Overview');

		await userEvent.keyboard('{Tab}');

		expect(queryControlElement('Move Overview right').tabIndex).toBe(-1);
		expect(document.activeElement).toBe(page.getByRole('tabpanel').element());
	});
});
