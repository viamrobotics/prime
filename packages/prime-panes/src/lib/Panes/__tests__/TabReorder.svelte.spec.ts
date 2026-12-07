import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { commands, page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { setReducedMotion } from '../../../../test/motion.ts';
import { readTabOrder } from '../../../../test/tab-order.ts';
import {
	camA,
	camB,
	camC,
	cameraRow,
	stackA,
	stackB,
	twoStacks
} from '../../../../test/layouts.ts';
import { queryFirstStrip, queryLastStrip, queryTab } from '../../../../test/locators.ts';
import StackPanes from '../../../../test/fixtures/StackPanes.svelte';

const TAB_PRESS = { x: 10, y: '50%' } as const;
const TAB_LIFTED = { x: 14.1, y: '50%' } as const;
const STRIP_PRESS = { x: '95%', y: '50%' } as const;
const STRIP_LIFTED = { x: '94%', y: '50%' } as const;
const STRIP_END = { x: '95%', y: '50%' } as const;
const BEFORE_TAB = { x: '10%', y: '50%' } as const;
const ABOVE_TAB = { x: '10%', y: -8 } as const;
const SOLO_TOP = { x: '50%', y: 10 } as const;
const SOLO_RIGHT_EDGE = { x: '90%', y: '50%' } as const;

function querySoloOverlay(): Locator {
	return page.getByPane('solo').getByDropOverlay();
}

async function lift(
	source: Locator,
	from: { x: number | `${number}%`; y: number | `${number}%` },
	to: { x: number | `${number}%`; y: number | `${number}%` }
) {
	await commands.mouseMove(source.selector, from);
	await commands.mouseDown();
	await commands.mouseMove(source.selector, to);
}

async function liftTab(source: Locator) {
	await lift(source, TAB_PRESS, TAB_LIFTED);
	await expect.element(source).not.toBeInTheDocument();
}

function liftStack(strip: Locator) {
	return lift(strip, STRIP_PRESS, STRIP_LIFTED);
}

afterEach(() => setReducedMotion('no-preference'));

describe('Panes.TabList: pressing a tab', () => {
	it('lifts the tab once the pointer moves 4px, with no hold', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera B'));

		await expect.element(page.getByDragGhost()).toHaveTextContent('Camera B');
		await commands.mouseUp();
	});
});

describe('Panes.TabList: the preview over its own strip', () => {
	it('shows the preview in the gap between the other two tabs with the lifted tab out of the strip', async () => {
		await setReducedMotion('reduce');
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryTab('Camera B').selector, BEFORE_TAB);

		await expect
			.poll(() => readTabOrder(queryFirstStrip()))
			.toEqual(['Camera B', 'preview Camera A', 'Camera C']);
		await commands.mouseUp();
	});

	it('renders the tab snippet for the dragged pane in the preview', async () => {
		render(StackPanes, { hasCustomTab: true });

		await liftTab(queryTab('Tab Camera A'));
		await commands.mouseMove(queryTab('Tab Camera C').selector, BEFORE_TAB);

		await expect.element(page.getByTabPreview()).toHaveTextContent('Tab Camera A');
		await commands.mouseUp();
	});

	it('leaves the label of the preview unseen, since the ghost shows it', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);

		await expect.element(page.getByTabPreview()).toBeVisible();
		await expect.element(page.getByTabPreview().getByText('Camera A')).not.toBeVisible();
		await commands.mouseUp();
	});

	it('hides the preview from assistive technology', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);

		await expect.element(page.getByTabPreview()).toHaveAttribute('aria-hidden', 'true');
		await commands.mouseUp();
	});

	it('shows no preview once the pointer leaves for an edge of the pane', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(querySoloOverlay().selector, SOLO_RIGHT_EDGE);

		await expect.element(page.getByDropIndicator()).toBeInTheDocument();
		await expect.element(page.getByTabPreview()).not.toBeInTheDocument();
		await commands.mouseUp();
	});

	it('shows the preview in the strip when no drop region is mounted', async () => {
		render(StackPanes, { dropRegion: 'none' });

		await liftTab(queryTab('Camera C'));
		await commands.mouseMove(queryTab('Camera A').selector, BEFORE_TAB);

		await expect.element(queryFirstStrip().getByTabPreview()).toBeInTheDocument();
		await expect
			.poll(() => readTabOrder(queryFirstStrip()))
			.toEqual(['preview Camera C', 'Camera A', 'Camera B']);
		await commands.mouseUp();
	});
});

describe('Panes.TabList: dropping in its own strip', () => {
	it('moves the dragged tab to the insertion index', async () => {
		const { component } = render(StackPanes);

		await liftTab(queryTab('Camera B'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);
		await commands.mouseUp();

		await expect
			.poll(() => component.readLayout())
			.toMatchObject({ first: { panes: [camA, camC, camB] } });
	});

	it('makes the dropped pane the active one', async () => {
		const { component } = render(StackPanes);

		await liftTab(queryTab('Camera B'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);
		await commands.mouseUp();

		await expect.poll(() => component.readLayout()).toMatchObject({ first: { activeId: 'cam-b' } });
	});

	it('moves the tab with a real touch drag', async () => {
		const { component } = render(StackPanes);

		await commands.touchStart(queryTab('Camera B').selector);
		await commands.touchMove(queryTab('Camera B').selector, { x: '90%', y: '50%' });
		await commands.touchMove(queryFirstStrip().selector, STRIP_END);
		await commands.touchEnd();

		await expect
			.poll(() => component.readLayout())
			.toMatchObject({ first: { panes: [camA, camC, camB] } });
	});

	it('restores the tab in its place when Escape cancels the drag', async () => {
		const { component } = render(StackPanes);
		await liftTab(queryTab('Camera B'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);
		await expect
			.poll(() => readTabOrder(queryFirstStrip()))
			.toEqual(['Camera A', 'Camera C', 'preview Camera B']);

		await userEvent.keyboard('{Escape}');

		await expect
			.poll(() => readTabOrder(queryFirstStrip()))
			.toEqual(['Camera A', 'Camera B', 'Camera C']);
		await commands.mouseUp();
		expect(component.readLayout()).toEqual(cameraRow);
	});
});

describe('Panes.TabList: dropping in the strip of another stack', () => {
	it('shows the preview at the insertion index of the other strip', async () => {
		render(StackPanes, { initialLayout: twoStacks });

		await liftTab(queryTab('A1'));
		await commands.mouseMove(queryTab('B2').selector, BEFORE_TAB);

		await expect
			.poll(() => readTabOrder(queryLastStrip()))
			.toEqual(['B1', 'preview A1', 'B2', 'B3']);
		await commands.mouseUp();
	});

	it('keeps the lifted tab out of its own strip while it hovers over another strip', async () => {
		render(StackPanes, { initialLayout: twoStacks });

		await liftTab(queryTab('A1'));
		await commands.mouseMove(queryTab('B2').selector, BEFORE_TAB);

		await expect.element(page.getByTabPreview()).toBeInTheDocument();
		await expect.poll(() => readTabOrder(queryFirstStrip())).toEqual(['A2']);
		await commands.mouseUp();
	});

	it('inserts the dropped pane at the insertion index and shows it', async () => {
		const { component } = render(StackPanes, { initialLayout: twoStacks });
		const [b1, b2, b3] = stackB.panes;
		const [a1] = stackA.panes;

		await liftTab(queryTab('A1'));
		await commands.mouseMove(queryTab('B2').selector, BEFORE_TAB);
		await commands.mouseUp();

		await expect
			.poll(() => component.readLayout())
			.toMatchObject({ second: { panes: [b1, a1, b2, b3], activeId: 'a1' } });
	});

	it('shows no preview over the region of an unstacked pane', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera B'));
		await commands.mouseMove(querySoloOverlay().selector, SOLO_TOP);

		await expect.element(page.getByDragGhost()).toHaveAttribute('data-form', 'tab');
		await expect.element(page.getByTabPreview()).not.toBeInTheDocument();
		await commands.mouseUp();
	});
});

describe('Panes.TabList: a drop region above the tabs', () => {
	it('inserts the dropped pane at the insertion index of the pointer over the region', async () => {
		const { component } = render(StackPanes, {
			initialLayout: twoStacks,
			dropRegion: 'top-strip'
		});

		const [b1, b2, b3] = stackB.panes;
		const [a1] = stackA.panes;

		await liftTab(queryTab('A1'));
		await commands.mouseMove(queryTab('B3').selector, ABOVE_TAB);
		await commands.mouseUp();

		await expect
			.poll(() => component.readLayout())
			.toMatchObject({ second: { panes: [b1, b2, a1, b3], activeId: 'a1' } });
	});
});

describe('Panes.TabList: dragging a whole stack', () => {
	it('previews every pane of the stack at the insertion index', async () => {
		render(StackPanes, { initialLayout: twoStacks });

		await liftStack(queryFirstStrip());
		await commands.mouseMove(queryTab('B2').selector, BEFORE_TAB);

		await expect
			.poll(() => readTabOrder(queryLastStrip()))
			.toEqual(['B1', 'preview A1', 'preview A2', 'B2', 'B3']);
		await commands.mouseUp();
	});

	it('keeps every tab of the stack in its own strip while it hovers over its own strip', async () => {
		render(StackPanes, { initialLayout: twoStacks });

		await liftStack(queryFirstStrip());
		await commands.mouseMove(queryFirstStrip().selector, { x: '2%', y: '50%' });

		await expect.element(page.getByDraggingPanes()).toBeInTheDocument();
		await expect.poll(() => readTabOrder(queryFirstStrip())).toEqual(['A1', 'A2']);
		await commands.mouseUp();
	});
});

describe('Panes drag ghost form', () => {
	it('is the tab form over its own tab strip', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);

		await expect.element(page.getByDragGhost()).toHaveAttribute('data-form', 'tab');
		await commands.mouseUp();
	});

	it('is the pane form over the edge of a pane', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(querySoloOverlay().selector, SOLO_RIGHT_EDGE);

		await expect.element(page.getByDragGhost()).toHaveAttribute('data-form', 'pane');
		await commands.mouseUp();
	});
});

describe('Panes.TabList: shifting the other tabs', () => {
	it('animates the tabs that shift around the preview', async () => {
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);

		await expect.poll(() => queryTab('Camera B').element().getAnimations()).toHaveLength(1);
		await commands.mouseUp();
	});

	it('shifts the tabs with no animation under prefers-reduced-motion', async () => {
		await setReducedMotion('reduce');
		render(StackPanes);

		await liftTab(queryTab('Camera A'));
		await commands.mouseMove(queryFirstStrip().selector, STRIP_END);

		await expect
			.poll(() => readTabOrder(queryFirstStrip()))
			.toEqual(['Camera B', 'Camera C', 'preview Camera A']);
		expect(queryTab('Camera B').element().getAnimations()).toHaveLength(0);
		await commands.mouseUp();
	});
});
