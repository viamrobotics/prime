import { describe, expect, it } from 'vitest';

import {
	camA,
	camB,
	camC,
	cameraRow,
	cameras,
	solo,
	stackB,
	twoStacks
} from '../../../../test/layouts.ts';
import {
	findPane,
	findStack,
	findStackHolding,
	listPanes,
	listSlots,
	listStacks
} from '../list-panes.ts';

describe('listPanes', () => {
	it('returns no panes for an undefined root', () => {
		expect(listPanes(undefined)).toEqual([]);
	});

	it('returns a lone pane', () => {
		expect(listPanes(solo)).toEqual([solo]);
	});

	it('returns a stack panes in tab order', () => {
		expect(listPanes(cameras)).toEqual([camA, camB, camC]);
	});

	it('returns the first child panes before the second', () => {
		expect(listPanes(cameraRow).map((pane) => pane.id)).toEqual([
			'cam-a',
			'cam-b',
			'cam-c',
			'solo'
		]);
	});

	it('flattens stacks on both sides of a split', () => {
		expect(listPanes(twoStacks).map((pane) => pane.id)).toEqual(['a1', 'a2', 'b1', 'b2', 'b3']);
	});
});

describe('listSlots', () => {
	it('returns no slots for an undefined root', () => {
		expect(listSlots(undefined)).toEqual([]);
	});

	it('keeps a stack whole as one slot, in position order', () => {
		expect(listSlots(cameraRow)).toEqual([cameras, solo]);
	});
});

describe('listStacks', () => {
	it('returns only the stacks, in position order', () => {
		expect(listStacks(twoStacks).map((stack) => stack.id)).toEqual(['stack-a', 'stack-b']);
	});

	it('returns no stacks for a layout of plain panes', () => {
		expect(listStacks(solo)).toEqual([]);
	});
});

describe('findPane', () => {
	it('finds a pane by id', () => {
		expect(findPane(cameraRow, 'solo')).toBe(solo);
	});

	it('finds a stacked pane by id', () => {
		expect(findPane(cameraRow, 'cam-b')).toBe(camB);
	});

	it('returns undefined for an id that names no pane', () => {
		expect(findPane(cameraRow, 'missing')).toBeUndefined();
	});

	it('returns undefined for a stack id', () => {
		expect(findPane(cameraRow, 'cameras')).toBeUndefined();
	});

	it('returns undefined for an undefined root', () => {
		expect(findPane(undefined, 'solo')).toBeUndefined();
	});
});

describe('findStack', () => {
	it('finds a stack by id', () => {
		expect(findStack(twoStacks, 'stack-b')).toBe(stackB);
	});

	it('returns undefined for a pane id', () => {
		expect(findStack(twoStacks, 'b1')).toBeUndefined();
	});

	it('returns undefined for an undefined root', () => {
		expect(findStack(undefined, 'stack-b')).toBeUndefined();
	});
});

describe('findStackHolding', () => {
	it('finds the stack that holds a pane', () => {
		expect(findStackHolding(twoStacks, 'b3')).toBe(stackB);
	});

	it('returns undefined for a pane outside any stack', () => {
		expect(findStackHolding(cameraRow, 'solo')).toBeUndefined();
	});

	it('returns undefined for a stack id', () => {
		expect(findStackHolding(twoStacks, 'stack-b')).toBeUndefined();
	});
});
