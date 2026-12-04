import { describe, expect, it } from 'vitest';

import { findNeighbor } from '../spatial-neighbor.ts';
import type { LayeredBounds, PaneBounds } from '../spatial-neighbor.ts';

function buildBounds(left: number, top: number, right: number, bottom: number): PaneBounds {
	return { left, top, right, bottom };
}

function buildPanes(entries: Record<string, LayeredBounds>) {
	return new Map(Object.entries(entries));
}

function buildLayered(layer: string, paneBounds: PaneBounds): LayeredBounds {
	return { ...paneBounds, layer };
}

describe('findNeighbor', () => {
	it.each([
		{ direction: 'left', expected: 'west' },
		{ direction: 'right', expected: 'east' },
		{ direction: 'top', expected: 'north' },
		{ direction: 'bottom', expected: 'south' }
	] as const)('finds the adjacent pane toward $direction', ({ direction, expected }) => {
		const panes = buildPanes({
			center: buildBounds(100, 100, 200, 200),
			west: buildBounds(0, 100, 100, 200),
			east: buildBounds(200, 100, 300, 200),
			north: buildBounds(100, 0, 200, 100),
			south: buildBounds(100, 200, 200, 300)
		});

		expect(findNeighbor(panes, 'center', direction)).toBe(expected);
	});

	it('prefers a pane that overlaps on the other axis over a closer one that does not', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			diagonalAndClose: buildBounds(100, 200, 200, 300),
			alignedAndFar: buildBounds(400, 0, 500, 100)
		});

		expect(findNeighbor(panes, 'current', 'right')).toBe('alignedAndFar');
	});

	it('keeps an overlapping pane over a closer one that does not overlap and is ranked after it', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			alignedAndFar: buildBounds(400, 0, 500, 100),
			diagonalAndClose: buildBounds(100, 200, 200, 300)
		});

		expect(findNeighbor(panes, 'current', 'right')).toBe('alignedAndFar');
	});

	it('takes the closer of two panes that both overlap', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			far: buildBounds(300, 0, 400, 100),
			near: buildBounds(150, 0, 250, 100)
		});

		expect(findNeighbor(panes, 'current', 'right')).toBe('near');
	});

	it('takes the pane with the larger overlap when two panes are equally close', () => {
		const panes = buildPanes({
			current: buildBounds(0, 100, 300, 200),
			narrow: buildBounds(0, 0, 100, 100),
			wide: buildBounds(100, 0, 300, 100)
		});

		expect(findNeighbor(panes, 'current', 'top')).toBe('wide');
	});

	it('takes the earlier pane when distance and overlap both tie', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 200),
			upper: buildBounds(100, 0, 200, 100),
			lower: buildBounds(100, 100, 200, 200)
		});

		expect(findNeighbor(panes, 'current', 'right')).toBe('upper');
	});

	it('treats gaps within a pixel as equal, so a rounding difference does not pick the pane', () => {
		const panes = buildPanes({
			current: buildBounds(0, 100, 300, 200),
			narrow: buildBounds(0, 0, 100, 100),
			wide: buildBounds(100, 0, 300, 99.5)
		});

		expect(findNeighbor(panes, 'current', 'top')).toBe('wide');
	});

	it('steps over the excluded pane to reach the one beyond it', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			moving: buildBounds(100, 0, 200, 100),
			beyond: buildBounds(200, 0, 300, 100)
		});

		expect(findNeighbor(panes, 'current', 'right', 'moving')).toBe('beyond');
	});

	it.each([{ direction: 'left' }, { direction: 'top' }] as const)(
		'finds nothing toward $direction at the outer edge',
		({ direction }) => {
			const panes = buildPanes({
				current: buildBounds(0, 0, 100, 100),
				east: buildBounds(100, 0, 200, 100)
			});

			expect(findNeighbor(panes, 'current', direction)).toBeUndefined();
		}
	);

	it.each([
		{ eastLeft: 99, expected: 'east' },
		{ eastLeft: 98, expected: undefined }
	])(
		'finds a pane starting at $eastLeft that faces the far edge at 100: $expected',
		({ eastLeft, expected }) => {
			const panes = buildPanes({
				current: buildBounds(0, 0, 100, 100),
				east: buildBounds(eastLeft, 0, 200, 100)
			});

			expect(findNeighbor(panes, 'current', 'right')).toBe(expected);
		}
	);

	it.each([
		{ wideBottom: 99, expected: 'wide' },
		{ wideBottom: 98, expected: 'narrow' }
	])('with a gap of $wideBottom to the wide pane, picks $expected', ({ wideBottom, expected }) => {
		const panes = buildPanes({
			current: buildBounds(0, 100, 300, 200),
			narrow: buildBounds(0, 0, 100, 100),
			wide: buildBounds(100, 0, 300, wideBottom)
		});

		expect(findNeighbor(panes, 'current', 'top')).toBe(expected);
	});

	it('prefers an overlapping pane over a closer one toward the left', () => {
		const panes = buildPanes({
			current: buildBounds(400, 0, 500, 100),
			diagonalAndClose: buildBounds(300, 200, 400, 300),
			alignedAndFar: buildBounds(0, 0, 100, 100)
		});

		expect(findNeighbor(panes, 'current', 'left')).toBe('alignedAndFar');
	});

	it('prefers an overlapping pane over a closer one toward the bottom', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			diagonalAndClose: buildBounds(200, 100, 300, 200),
			alignedAndFar: buildBounds(0, 400, 100, 500)
		});

		expect(findNeighbor(panes, 'current', 'bottom')).toBe('alignedAndFar');
	});

	it('finds nothing when the only pane beyond is excluded', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			moving: buildBounds(100, 0, 200, 100)
		});

		expect(findNeighbor(panes, 'current', 'right', 'moving')).toBeUndefined();
	});

	it('ignores a pane whose near edge does not face the far edge', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			overlapping: buildBounds(50, 0, 150, 100)
		});

		expect(findNeighbor(panes, 'current', 'right')).toBeUndefined();
	});

	it('never returns the current pane, even when it has no width', () => {
		const panes = buildPanes({ current: buildBounds(100, 0, 100, 100) });

		expect(findNeighbor(panes, 'current', 'right')).toBeUndefined();
	});

	it('finds nothing for a pane that has no bounds', () => {
		const panes = buildPanes({ other: buildBounds(0, 0, 100, 100) });

		expect(findNeighbor(panes, 'missing', 'right')).toBeUndefined();
	});

	it('never takes a pane from another layer, even when it is nearer', () => {
		const panes = buildPanes({
			current: buildLayered('window', buildBounds(0, 0, 100, 100)),
			baseNear: buildBounds(100, 0, 200, 100),
			otherWindowNear: buildLayered('other-window', buildBounds(100, 0, 200, 100)),
			sameWindowFar: buildLayered('window', buildBounds(400, 0, 500, 100))
		});

		expect(findNeighbor(panes, 'current', 'right')).toBe('sameWindowFar');
	});

	it('takes no pane from a window for a base pane', () => {
		const panes = buildPanes({
			current: buildBounds(0, 0, 100, 100),
			windowNear: buildLayered('window', buildBounds(100, 0, 200, 100))
		});

		expect(findNeighbor(panes, 'current', 'right')).toBeUndefined();
	});
});
