import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { queryMoveTrigger } from '../../../../test/locators.ts';
import BoundPanes from '../../../../test/fixtures/BoundPanes.svelte';
import ControlledPanes from '../../../../test/fixtures/ControlledPanes.svelte';

import type { LayoutNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';

const FRAME_HEIGHT = 600;
const TRIGGER_HIT_AREA_PX = 8;
const TRIGGER_CENTER_PX = TRIGGER_HIT_AREA_PX / 2;
const DRAG_DISTANCE_PX = 100;
const RIGHT = { x: '90%', y: '50%' } as const;
const LINK = 'rgb(0, 102, 204)';

type Received = (LayoutNode<PaneData> | undefined)[];

function querySeparator(index = 0): Locator {
	return page.getByRole('separator').nth(index);
}

function querySetRootTo70Button(): Locator {
	return page.getByRole('button', { name: 'Set root to 70%' });
}

function readOwner(): string | null {
	return page.getByTestId('owner').element().textContent;
}

function readPanels(index = 0): HTMLElement[] {
	return querySeparator(index)
		.element()
		.getAttribute('aria-controls')!
		.split(' ')
		.map((id) => document.getElementById(id)!);
}

function measureRootFirstPanelShare(): number {
	return readPanels()[0]!.getBoundingClientRect().height / FRAME_HEIGHT;
}

function readRatio(node: LayoutNode<PaneData> | undefined): number | undefined {
	return node?.type === 'split' ? node.ratio : undefined;
}

function waitNextFrames() {
	return new Promise<void>((resolve) =>
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
	);
}

async function dragRootSeparatorDown() {
	await commands.mouseMove(querySeparator().selector);
	await commands.mouseDown();
	await commands.mouseMove(querySeparator().selector, {
		x: 100,
		y: TRIGGER_CENTER_PX + DRAG_DISTANCE_PX
	});
}

describe('Panes rendering', () => {
	it('renders one pane per leaf, each given its node', async () => {
		render(BoundPanes);

		await expect.element(page.getByRole('region').first()).toBeVisible();
		const panes = page.getByRole('region').elements();
		expect(panes.map((pane) => pane.getAttribute('data-pane-id'))).toEqual([
			'mycam',
			'mytimeseries',
			'mysensor',
			'mycam2'
		]);

		expect(panes.map((pane) => pane.textContent?.trim())).toEqual([
			'Camera',
			'Time series',
			'Sensor stat',
			'Camera 2'
		]);
	});

	it('pins the move announcement region to the top of the root, so it never stretches a scrolling ancestor', async () => {
		render(BoundPanes);

		const status = page.getByRole('status').element();
		const root = status.parentElement!;

		expect(status.getBoundingClientRect().top).toBeLessThanOrEqual(
			root.getBoundingClientRect().top
		);
	});

	it('names every separator', async () => {
		render(BoundPanes);

		await expect
			.poll(() => page.getByRole('separator', { name: 'Resize panes' }).elements())
			.toHaveLength(3);
	});

	it.each([
		{ split: 'root column', index: 0, orientation: 'horizontal' },
		{ split: 'inner row', index: 1, orientation: 'vertical' }
	])('orients the $split separator $orientation', async ({ index, orientation }) => {
		render(BoundPanes);

		await expect.element(querySeparator(index)).toHaveAttribute('aria-orientation', orientation);
	});

	it("sizes the root split's first panel from ratio", async () => {
		render(BoundPanes);

		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.3, 2);
	});

	it('gives the root split second panel the remaining height', async () => {
		render(BoundPanes);
		const [first, second] = readPanels();

		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.3, 2);
		expect(
			first!.getBoundingClientRect().height + second!.getBoundingClientRect().height,
			'panels meet edge to edge'
		).toBeCloseTo(FRAME_HEIGHT, 0);
	});

	it('gives every pane a distinct id across two views of the same data', async () => {
		render(BoundPanes);
		render(BoundPanes);

		await expect.element(querySeparator(5)).toBeVisible();
		const claimed = page
			.getByRole('separator')
			.elements()
			.flatMap((element) => [element.id, ...element.getAttribute('aria-controls')!.split(' ')]);
		expect(claimed).toHaveLength(18);
		expect(new Set(claimed).size).toBe(18);
	});
});

describe('Panes resize trigger', () => {
	it('is an 8px hit area centered on the boundary that takes no layout space', async () => {
		render(BoundPanes);
		await expect.element(querySeparator()).toBeVisible();
		const trigger = querySeparator().element();
		const [first, second] = readPanels();

		const boundary = first!.getBoundingClientRect().bottom;
		expect(second!.getBoundingClientRect().top, 'panels meet').toBeCloseTo(boundary, 0);
		expect(trigger.getBoundingClientRect().height).toBe(TRIGGER_HIT_AREA_PX);
		expect(trigger.getBoundingClientRect().top + TRIGGER_CENTER_PX).toBeCloseTo(boundary, 0);
	});

	it('sits above both panels', async () => {
		render(BoundPanes);
		await expect.element(querySeparator()).toBeVisible();
		const trigger = querySeparator().element();
		const boundary = readPanels()[0]!.getBoundingClientRect().bottom;
		const x = trigger.getBoundingClientRect().left + 100;

		expect(document.elementFromPoint(x, boundary - 2)).toBe(trigger);
		expect(document.elementFromPoint(x, boundary + 2)).toBe(trigger);
	});

	it('shows a 2px link-colored outline offset 2px on keyboard focus', async () => {
		render(BoundPanes);
		await userEvent.click(querySetRootTo70Button());
		await userEvent.tab();

		await expect.element(querySeparator()).toHaveFocus();
		await expect.element(querySeparator()).toHaveStyle({
			outlineStyle: 'solid',
			outlineWidth: '2px',
			outlineOffset: '2px',
			outlineColor: LINK
		});
	});
});

describe('Panes resize writeback', () => {
	it('writes an accepted keyboard resize back to the owner', async () => {
		render(ControlledPanes, { accept: true });

		querySeparator().element().focus();
		await userEvent.keyboard('{ArrowDown}');

		await expect.poll(() => Number(readOwner())).toBeCloseTo(0.31, 2);
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.31, 2);
	});

	it('keeps a deep $state owner in sync with a keyboard resize and does not snap back', async () => {
		render(BoundPanes);

		querySeparator().element().focus();
		await userEvent.keyboard('{ArrowDown}');

		await expect.poll(() => Number(readOwner())).toBeCloseTo(0.31, 2);
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.31, 2);
	});

	it('snaps the panel back when the setter rejects the resize', async () => {
		const received: Received = [];
		render(ControlledPanes, { accept: false, received });
		await waitNextFrames();

		querySeparator().element().focus();
		await userEvent.keyboard('{ArrowDown}');

		await expect.poll(() => received.length).toBe(1);
		expect(readRatio(received[0])).toBeCloseTo(0.31, 2);
		expect(readOwner()).toBe('0.3');
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.3, 2);
	});

	it('moves the panel with the pointer during a drag', async () => {
		render(ControlledPanes, { accept: true });

		await dragRootSeparatorDown();

		await expect.element(querySeparator()).toHaveAttribute('data-dragging');
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.4667, 2);
		await commands.mouseUp();
	});

	it('writes the dragged size back on release', async () => {
		const received: Received = [];
		render(ControlledPanes, { accept: true, received });

		await dragRootSeparatorDown();
		await commands.mouseUp();

		await expect.poll(() => received.length).toBe(1);
		expect(readRatio(received[0])).toBeCloseTo(0.4667, 2);
	});

	it('does not write when the separator is clicked without moving', async () => {
		const received: Received = [];
		render(ControlledPanes, { accept: true, received, initialRatio: 0.104 });

		await userEvent.click(querySeparator());

		expect(received).toEqual([]);
		expect(readOwner()).toBe('0.104');
	});

	it('does not write a size from before an external change when clicked without moving', async () => {
		const received: Received = [];
		render(ControlledPanes, { accept: true, received });
		querySeparator().element().focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.poll(() => received.length).toBe(1);
		await userEvent.click(querySetRootTo70Button());
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.7, 2);

		await userEvent.click(querySeparator());

		expect(received).toHaveLength(1);
		expect(readOwner()).toBe('0.7');
	});

	it('places a pane through a deep $state owner, which stores a proxy rather than the result', async () => {
		render(BoundPanes, { handles: true });
		await userEvent.click(queryMoveTrigger('Camera'));

		const destination = page.getByRole('group', {
			name: 'Move Camera to Time series',
			exact: true
		});

		await commands.mouseMove(destination.selector, RIGHT);
		await commands.mouseDown();
		await commands.mouseUp();

		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent('Camera placed right of Time series.');
	});
});

describe('Panes external sync', () => {
	it('follows a layout the owner assigns from outside', async () => {
		render(BoundPanes);

		await userEvent.click(querySetRootTo70Button());

		await expect.poll(readOwner).toBe('0.7');
		await expect.poll(measureRootFirstPanelShare).toBeCloseTo(0.7, 2);
	});
});

describe('Panes consumer root handlers', () => {
	it('passes a key pressed inside the root to the consumer onkeydown', async () => {
		const onkeydown = vi.fn();
		render(BoundPanes, { handles: true, rootProps: { onkeydown } });
		queryMoveTrigger('Camera').element().focus();

		await userEvent.keyboard('x');

		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'x' }));
	});

	it('still cancels move mode on Escape when the consumer passes onkeydown', async () => {
		render(BoundPanes, { handles: true, rootProps: { onkeydown: vi.fn() } });
		await userEvent.click(queryMoveTrigger('Camera'));

		await userEvent.keyboard('{Escape}');

		await expect.element(page.getByRole('status')).toHaveTextContent('Move canceled.');
	});

	it('passes a press inside the root to the consumer onpointerdown', async () => {
		const onpointerdown = vi.fn();
		render(BoundPanes, { rootProps: { onpointerdown } });

		await userEvent.click(page.getByRole('region', { name: 'Camera', exact: true }));

		expect(onpointerdown).toHaveBeenCalledTimes(1);
	});

	it('passes focus leaving the root to the consumer onfocusout', async () => {
		const onfocusout = vi.fn();
		render(BoundPanes, { handles: true, rootProps: { onfocusout } });
		queryMoveTrigger('Camera').element().focus();

		await userEvent.click(querySetRootTo70Button());

		expect(onfocusout).toHaveBeenCalledTimes(1);
	});

	it('still ends move mode when focus leaves the root and the consumer passes onfocusout', async () => {
		render(BoundPanes, { handles: true, rootProps: { onfocusout: vi.fn() } });
		await userEvent.click(queryMoveTrigger('Camera'));

		await userEvent.click(querySetRootTo70Button());

		await expect.element(page.getByRole('status')).toHaveTextContent('Move canceled.');
	});
});
