import { describe, expect, it } from 'vitest';

import {
	computeDragRegion,
	computeDropRegion,
	computePaneDropRegion,
	computeInsertionIndex,
	computeNearestEdge,
	regionToPlacement,
	computeStackSide
} from '../drop-region.ts';

const LEFT = 50;
const TOP = 75;
const WIDTH = 100;
const HEIGHT = 40;
const CENTER_X = LEFT + WIDTH / 2;
const CENTER_Y = TOP + HEIGHT / 2;
const RECT = { left: LEFT, top: TOP, width: WIDTH, height: HEIGHT };
const BODY = { left: 50, top: 100, width: 200, height: 300 };
const BODY_CENTER_X = 150;
const STACK_RECT = { left: 50, top: 50, width: 200, height: 50 };
const TAB_RECTS = [
	{ left: 0, top: 0, width: 100, height: 30 },
	{ left: 100, top: 0, width: 100, height: 30 },
	{ left: 200, top: 0, width: 100, height: 30 }
];

describe('computeDropRegion', () => {
	it('returns center at the middle of the rect', () => {
		expect(computeDropRegion(CENTER_X, CENTER_Y, RECT)).toBe('center');
	});

	it.each([
		{ place: 'left', clientX: LEFT + 5, clientY: TOP + 15, expected: 'left' },
		{ place: 'top', clientX: LEFT + 45, clientY: TOP + 1, expected: 'top' },
		{
			place: 'top by normalized offset, left by pixel offset',
			clientX: 70,
			clientY: 80,
			expected: 'top'
		}
	])('picks the $place axis in a corner', ({ clientX, clientY, expected }) => {
		expect(computeDropRegion(clientX, clientY, RECT)).toBe(expected);
	});

	it.each([
		{ edge: 'top', clientX: 60, clientY: 79 },
		{ edge: 'bottom', clientX: 140, clientY: 111 }
	])('reads a point on the exact diagonal as $edge', ({ clientX, clientY, edge }) => {
		expect(computeDropRegion(clientX, clientY, RECT)).toBe(edge);
	});

	it.each([
		{ axis: 'x', clientX: CENTER_X + 0.39 * (WIDTH / 2), clientY: CENTER_Y },
		{ axis: 'y', clientX: CENTER_X, clientY: CENTER_Y - 0.39 * (HEIGHT / 2) }
	])('treats just inside the center threshold on $axis as center', ({ clientX, clientY }) => {
		expect(computeDropRegion(clientX, clientY, RECT)).toBe('center');
	});

	it.each([
		{ edge: 'right', clientX: CENTER_X + 0.41 * (WIDTH / 2), clientY: CENTER_Y },
		{ edge: 'left', clientX: CENTER_X - 0.41 * (WIDTH / 2), clientY: CENTER_Y },
		{ edge: 'top', clientX: CENTER_X, clientY: CENTER_Y - 0.41 * (HEIGHT / 2) },
		{ edge: 'bottom', clientX: CENTER_X, clientY: CENTER_Y + 0.41 * (HEIGHT / 2) }
	])('treats just outside the center threshold as $edge', ({ clientX, clientY, edge }) => {
		expect(computeDropRegion(clientX, clientY, RECT)).toBe(edge);
	});
});

describe('regionToPlacement', () => {
	it.each([
		['left', 'row', 'first'],
		['right', 'row', 'second'],
		['top', 'column', 'first'],
		['bottom', 'column', 'second']
	] as const)('maps %s to a %s split with the pane in %s', (region, direction, key) => {
		expect(regionToPlacement(region)).toEqual({ direction, key });
	});
});

describe('computePaneDropRegion', () => {
	it.each([
		{ place: 'inside', clientX: BODY_CENTER_X, clientY: 75 },
		{ place: 'on the inclusive top-left corner of', clientX: 50, clientY: 50 }
	])('is stack $place the stack rect', ({ clientX, clientY }) => {
		expect(computePaneDropRegion(clientX, clientY, BODY, STACK_RECT)).toBe('stack');
	});

	it.each([
		{ place: 'the exclusive bottom', clientX: BODY_CENTER_X, clientY: 100 },
		{ place: 'above', clientX: BODY_CENTER_X, clientY: 49 },
		{ place: 'the exclusive right', clientX: 250, clientY: 75 }
	])('is not stack at $place of the stack rect', ({ clientX, clientY }) => {
		expect(computePaneDropRegion(clientX, clientY, BODY, STACK_RECT)).toBe('top');
	});

	it('is never stack when there is no stack rect', () => {
		expect(computePaneDropRegion(BODY_CENTER_X, 60, BODY, undefined)).toBe('top');
	});

	it.each([
		{ place: 'above', clientX: BODY_CENTER_X, clientY: 10, expected: 'top' },
		{ place: 'below', clientX: BODY_CENTER_X, clientY: 900, expected: 'bottom' },
		{ place: 'left of', clientX: -40, clientY: 250, expected: 'left' },
		{ place: 'right of', clientX: 700, clientY: 250, expected: 'right' }
	])('reads $expected for a point $place the body', ({ clientX, clientY, expected }) => {
		expect(computePaneDropRegion(clientX, clientY, BODY, undefined)).toBe(expected);
	});

	it.each([
		{ expected: 'left', clientX: 55, clientY: 250 },
		{ expected: 'right', clientX: 245, clientY: 250 },
		{ expected: 'bottom', clientX: BODY_CENTER_X, clientY: 395 },
		{ expected: 'center', clientX: BODY_CENTER_X, clientY: 250 }
	])('keeps $expected for a point inside the body', ({ clientX, clientY, expected }) => {
		expect(computePaneDropRegion(clientX, clientY, BODY, STACK_RECT)).toBe(expected);
	});
});

describe('computeDragRegion', () => {
	it('is stack over the drop region', () => {
		const zones = {
			bodyRect: BODY,
			regionRect: STACK_RECT,
			tabListRect: undefined,
			isOwnStack: false
		};

		expect(computeDragRegion(150, 75, zones)).toBe('stack');
	});

	it('is stack for a dragged tab over its own tab list with no drop region', () => {
		const zones = {
			bodyRect: BODY,
			regionRect: undefined,
			tabListRect: STACK_RECT,
			isOwnStack: true
		};

		expect(computeDragRegion(150, 75, zones)).toBe('stack');
	});

	it('reads an edge, not stack, over a foreign tab list with no drop region', () => {
		const zones = {
			bodyRect: BODY,
			regionRect: undefined,
			tabListRect: STACK_RECT,
			isOwnStack: false
		};

		expect(computeDragRegion(150, 75, zones)).toBe('top');
	});

	it.each([
		{ place: 'the center of the body', clientX: 150, clientY: 250, expected: 'center' },
		{ place: 'the left of the body', clientX: 55, clientY: 250, expected: 'left' }
	])('is $expected outside both, over $place', ({ clientX, clientY, expected }) => {
		const zones = {
			bodyRect: BODY,
			regionRect: STACK_RECT,
			tabListRect: STACK_RECT,
			isOwnStack: true
		};

		expect(computeDragRegion(clientX, clientY, zones)).toBe(expected);
	});
});

describe('computeNearestEdge', () => {
	it.each([
		{ expected: 'left', clientX: 60, clientY: 250 },
		{ expected: 'right', clientX: 240, clientY: 250 },
		{ expected: 'top', clientX: 150, clientY: 110 },
		{ expected: 'bottom', clientX: 150, clientY: 390 },
		{ expected: 'left', clientX: 60, clientY: 200 },
		{ expected: 'top', clientX: 90, clientY: 105 }
	])('is $expected for ($clientX, $clientY)', ({ clientX, clientY, expected }) => {
		expect(computeNearestEdge(clientX, clientY, BODY)).toBe(expected);
	});

	it('reads a point outside the pane by its dominant axis', () => {
		expect(computeNearestEdge(700, 250, BODY)).toBe('right');
	});

	it.each([
		{ edge: 'top', clientX: 70, clientY: 130 },
		{ edge: 'bottom', clientX: 230, clientY: 370 }
	])('reads a point on the exact diagonal as $edge', ({ clientX, clientY, edge }) => {
		expect(computeNearestEdge(clientX, clientY, BODY)).toBe(edge);
	});

	it('reads the exact center as top', () => {
		expect(computeNearestEdge(150, 250, BODY)).toBe('top');
	});

	it.each([
		{ edge: 'top', clientX: 70, clientY: 130 },
		{ edge: 'bottom', clientX: 230, clientY: 370 },
		{ edge: 'top', clientX: 230, clientY: 130 },
		{ edge: 'bottom', clientX: 70, clientY: 370 }
	])(
		'picks $edge as computeDropRegion does on the diagonal at ($clientX, $clientY)',
		({ clientX, clientY, edge }) => {
			expect(computeDropRegion(clientX, clientY, BODY)).toBe(edge);
			expect(computeNearestEdge(clientX, clientY, BODY)).toBe(edge);
		}
	);

	it('picks top at the exact center as computeStackSide does', () => {
		expect(computeNearestEdge(150, 250, BODY)).toBe(computeStackSide(BODY, BODY));
	});
});

describe('computeStackSide', () => {
	it.each([
		{ place: 'above', rect: { left: 50, top: 50, width: 200, height: 50 }, side: 'top' },
		{ place: 'below', rect: { left: 50, top: 400, width: 200, height: 50 }, side: 'bottom' },
		{ place: 'left of', rect: { left: 0, top: 100, width: 50, height: 300 }, side: 'left' },
		{ place: 'right of', rect: { left: 250, top: 100, width: 50, height: 300 }, side: 'right' },
		{
			place: 'over the middle of',
			rect: { left: 100, top: 200, width: 100, height: 100 },
			side: 'top'
		}
	] as const)('is $side for a region $place the body', ({ rect, side }) => {
		expect(computeStackSide(rect, BODY)).toBe(side);
	});
});

describe('computeInsertionIndex', () => {
	it.each([
		{ place: 'before every tab', clientX: -20, tabs: TAB_RECTS, expected: 0 },
		{ place: 'inside the first half of the first tab', clientX: 49, tabs: TAB_RECTS, expected: 0 },
		{ place: 'exactly at the first center', clientX: 50, tabs: TAB_RECTS, expected: 0 },
		{ place: 'just past the first center', clientX: 51, tabs: TAB_RECTS, expected: 1 },
		{ place: 'between the first two tabs', clientX: 100, tabs: TAB_RECTS, expected: 1 },
		{ place: 'exactly at the second center', clientX: 150, tabs: TAB_RECTS, expected: 1 },
		{ place: 'between the last two tabs', clientX: 200, tabs: TAB_RECTS, expected: 2 },
		{ place: 'exactly at the last center', clientX: 250, tabs: TAB_RECTS, expected: 2 },
		{ place: 'after every tab', clientX: 400, tabs: TAB_RECTS, expected: 3 },
		{ place: 'over an empty strip', clientX: 100, tabs: [], expected: 0 }
	])('is $expected for a point $place', ({ clientX, tabs, expected }) => {
		expect(computeInsertionIndex(clientX, tabs)).toBe(expected);
	});
});
