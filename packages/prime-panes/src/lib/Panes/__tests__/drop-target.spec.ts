import { describe, expect, it } from 'vitest';

import type { FloatNode, LayoutNode, PaneNode, StackNode } from '../../layout.ts';
import {
	hasDestination,
	isInWindow,
	findSkippedPaneId,
	resolveDropTarget
} from '../drop-target.ts';

const own = buildStack('s1', ['a', 'b', 'c']);
const other = buildStack('s2', ['x', 'y']);
const skippedPaneRoot = buildSplit(buildStack('s', ['a', 'b'], 'b'), buildPane('c'));

function buildPane(id: string): PaneNode<unknown> {
	return { type: 'pane', id, data: undefined };
}

function buildStack(id: string, paneIds: string[], activeId = paneIds[0]): StackNode<unknown> {
	return { type: 'stack', id, panes: paneIds.map(buildPane), activeId };
}

function buildSplit(first: LayoutNode<unknown>, second: LayoutNode<unknown>): LayoutNode<unknown> {
	return { type: 'split', id: 'root', direction: 'row', ratio: 0.5, first, second };
}

function buildFloat(
	base: LayoutNode<unknown> | undefined,
	content: LayoutNode<unknown>
): FloatNode<unknown> {
	return {
		type: 'float',
		id: 'float',
		base,
		floats: [{ id: 'window', rect: { x: 0, y: 0, width: 100, height: 100 }, content }]
	};
}

describe('resolveDropTarget', () => {
	it('has no target for a float dragged over a pane', () => {
		expect(
			resolveDropTarget({ type: 'float', id: 'w' }, buildPane('a'), undefined, 'left', 0)
		).toBe(undefined);
	});

	it('ignores a stack dragged over its own stack', () => {
		expect(
			resolveDropTarget({ type: 'stack', id: 's1' }, buildPane('a'), own, 'left', undefined)
		).toBe(undefined);
	});

	it.each([
		['another stack', other, 'x'],
		['a lone pane', undefined, 'p']
	])('targets the node when a stack is dragged over %s', (_name, over, nodeId) => {
		expect(
			resolveDropTarget({ type: 'stack', id: 's1' }, buildPane(nodeId), over, 'top', 1)
		).toEqual({
			targetId: nodeId,
			region: 'top',
			index: 1
		});
	});

	it('ignores center of its own stack for a pane', () => {
		expect(resolveDropTarget({ type: 'pane', id: 'b' }, buildPane('a'), own, 'center', 0)).toBe(
			undefined
		);
	});

	it('reorders through the source pane on the stack region of its own stack', () => {
		expect(resolveDropTarget({ type: 'pane', id: 'b' }, buildPane('a'), own, 'stack', 2)).toEqual({
			targetId: 'b',
			region: 'stack',
			index: 2
		});
	});

	it('places an edge of its own stack through the first stack-mate', () => {
		expect(resolveDropTarget({ type: 'pane', id: 'a' }, buildPane('a'), own, 'right', 2)).toEqual({
			targetId: 'b',
			region: 'right'
		});
	});

	it('skips the source when picking a stack-mate', () => {
		expect(
			resolveDropTarget({ type: 'pane', id: 'b' }, buildPane('b'), own, 'left', undefined)
		).toEqual({ targetId: 'a', region: 'left' });
	});

	it('reads center for a pane over itself unstacked', () => {
		expect(
			resolveDropTarget({ type: 'pane', id: 'p' }, buildPane('p'), undefined, 'left', 3)
		).toEqual({
			targetId: 'p',
			region: 'center'
		});
	});

	it.each([
		['left', undefined],
		['center', undefined],
		['stack', 1]
	] as const)('passes %s and index %s through over another pane', (region, index) => {
		expect(
			resolveDropTarget({ type: 'pane', id: 'p' }, buildPane('q'), undefined, region, index)
		).toEqual({ targetId: 'q', region, index });
	});

	it('passes through over a different stack', () => {
		expect(resolveDropTarget({ type: 'pane', id: 'a' }, buildPane('x'), other, 'stack', 0)).toEqual(
			{
				targetId: 'x',
				region: 'stack',
				index: 0
			}
		);
	});
});

describe('hasDestination', () => {
	it('is false for a pane alone in the layout', () => {
		expect(
			hasDestination(buildPane('a'), { type: 'pane', id: 'a' }),
			'a lone pane has nowhere to go'
		).toBe(false);
	});

	it('is true for a pane beside another pane', () => {
		expect(
			hasDestination(buildSplit(buildPane('a'), buildPane('b')), { type: 'pane', id: 'a' }),
			'a second pane is a destination'
		).toBe(true);
	});

	it('counts stacked panes for a pane', () => {
		expect(
			hasDestination(buildStack('s', ['a', 'b']), { type: 'pane', id: 'a' }),
			'a stack-mate is a destination'
		).toBe(true);
	});

	it('is false for a stack that is the only slot', () => {
		expect(
			hasDestination(buildStack('s', ['a', 'b']), { type: 'stack', id: 's' }),
			'its own slot is no destination'
		).toBe(false);
	});

	it('is true for a stack beside another slot', () => {
		expect(
			hasDestination(buildSplit(buildStack('s', ['a', 'b']), buildPane('c')), {
				type: 'stack',
				id: 's'
			}),
			'another slot is a destination'
		).toBe(true);
	});

	it('is false for an empty layout', () => {
		expect(hasDestination(undefined, { type: 'pane', id: 'a' }), 'no layout, no destination').toBe(
			false
		);
	});

	it('is false for a float even with other panes', () => {
		expect(
			hasDestination(buildSplit(buildPane('a'), buildPane('b')), { type: 'float', id: 'w' }),
			'a float moves by rect, not by drop'
		).toBe(false);
	});
});

describe('findSkippedPaneId', () => {
	it.each([
		['no source', undefined, undefined],
		['a float', { type: 'float', id: 'w' }, undefined],
		['an unstacked pane', { type: 'pane', id: 'c' }, 'c'],
		['a stacked pane', { type: 'pane', id: 'a' }, undefined],
		['a stack, its shown pane', { type: 'stack', id: 's' }, 'b'],
		['an unknown stack', { type: 'stack', id: 'nope' }, undefined]
	] as const)('skips for %s', (_name, source, expected) => {
		expect(findSkippedPaneId(skippedPaneRoot, source)).toBe(expected);
	});
});

describe('isInWindow', () => {
	it('is false for an empty layout', () => {
		expect(isInWindow(undefined, 'a'), 'no layout holds nothing').toBe(false);
	});

	it('is false for a node outside every float', () => {
		expect(
			isInWindow(buildSplit(buildPane('a'), buildPane('b')), 'a'),
			'a docked pane is no window'
		).toBe(false);
	});

	it('is true for a pane inside a float entry', () => {
		expect(
			isInWindow(buildFloat(buildPane('a'), buildPane('w')), 'w'),
			'w sits in the window'
		).toBe(true);
	});

	it('is true for a stack nested in a split inside a float entry', () => {
		const root = buildFloat(
			buildPane('a'),
			buildSplit(buildPane('x'), buildStack('s', ['p', 'q']))
		);

		expect(isInWindow(root, 's'), 'the stack sits in the window').toBe(true);
	});

	it('is false for the base of a float', () => {
		expect(isInWindow(buildFloat(buildPane('a'), buildPane('w')), 'a'), 'the base is docked').toBe(
			false
		);
	});

	it('is true for a window inside the first branch of a split', () => {
		const root = buildSplit(buildFloat(buildPane('a'), buildPane('w')), buildPane('b'));

		expect(isInWindow(root, 'w'), 'w sits in a window under the split').toBe(true);
	});

	it('is true for a window inside the second branch of a split', () => {
		const root = buildSplit(buildPane('b'), buildFloat(buildPane('a'), buildPane('w')));

		expect(isInWindow(root, 'w'), 'w sits in a window under the split').toBe(true);
	});
});
