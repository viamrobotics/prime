import { describe, expect, it } from 'vitest';

import { listChildren, removeChild, replaceChild, replaceChildren } from '../node-kind.ts';
import { camA, camB, camC, cameras, solo, expectStack } from '../../../test/layouts.ts';

import type { SplitNode } from '../layout.ts';
import type { PaneData } from '../../../test/layouts.ts';

const rowSplit: SplitNode<PaneData> = {
	type: 'split',
	id: 'split',
	direction: 'row',
	ratio: 0.5,
	first: camA,
	second: camB
};

describe('node-kind registry', () => {
	it('lists no children for a pane', () => {
		expect(listChildren(solo)).toEqual([]);
	});

	it.each([
		['split', rowSplit, [camA, camB]],
		['stack', cameras, [camA, camB, camC]]
	])('lists the children of a %s in order', (_kind, node, expected) => {
		expect(listChildren(node)).toEqual(expected);
	});

	it.each([
		['split', rowSplit, [camA, camB]],
		['stack', cameras, [camA, camB, camC]]
	])('returns the same %s when every child is the same reference', (_kind, node, children) => {
		expect(replaceChildren(node, children)).toBe(node);
	});

	it.each([
		['split', rowSplit, 0, camA],
		['stack', cameras, 2, camC]
	])(
		'replaceChild returns the same %s for the child already there',
		(_kind, node, index, child) => {
			expect(replaceChild(node, index, child)).toBe(node);
		}
	);

	it('keeps the shown position active when the panes of a stack are exchanged', () => {
		const exchanged = expectStack(replaceChildren(cameras, [camB, camA, camC]));

		expect(exchanged.activeId).toBe('cam-b');
	});

	it('throws when a stack is given a node that is not a pane', () => {
		expect(() => replaceChildren(cameras, [camA, rowSplit, camC])).toThrow(
			'A stack holds only panes.'
		);
	});

	it.each([
		[0, 'cam-b'],
		[1, 'cam-a']
	])('collapses a split without child %i to its sibling', (index, siblingId) => {
		expect(removeChild(rowSplit, index)?.id).toBe(siblingId);
	});
});
