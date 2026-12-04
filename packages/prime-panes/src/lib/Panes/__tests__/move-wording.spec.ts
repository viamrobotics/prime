import { describe, expect, it } from 'vitest';

import {
	formatDockedMessage,
	formatFloatedMessage,
	formatFloatName,
	joinLabels,
	missingMoveTriggerWarnings,
	formatPlacedMessage,
	formatReorderedMessage,
	formatReorderName,
	formatTargetName
} from '../move-wording.ts';

import type { DropRegion } from '../../drop-region.ts';

describe('joinLabels', () => {
	it('returns a single label as is', () => {
		expect(joinLabels(['Camera A'])).toBe('Camera A');
	});

	it('joins two labels with and', () => {
		expect(joinLabels(['Camera A', 'Camera B'])).toBe('Camera A and Camera B');
	});

	it('joins three labels with commas and a final and', () => {
		expect(joinLabels(['Camera A', 'Camera B', 'Camera C'])).toBe(
			'Camera A, Camera B, and Camera C'
		);
	});
});

describe('formatTargetName', () => {
	it.each<[DropRegion, string]>([
		['left', 'Place Cam A left of Cam B'],
		['right', 'Place Cam A right of Cam B'],
		['top', 'Place Cam A above Cam B'],
		['bottom', 'Place Cam A below Cam B'],
		['center', 'Swap Cam A with Cam B'],
		['stack', 'Stack Cam A with Cam B']
	])('names the %s region', (region, expected) => {
		expect(formatTargetName(region, 'Cam A', 'Cam B')).toBe(expected);
	});

	it('adds the tab position to a stack target', () => {
		expect(formatTargetName('stack', 'Cam A', 'Cam B', { position: 2, total: 4 })).toBe(
			'Stack Cam A with Cam B at position 2 of 4'
		);
	});

	it('ignores the tab position for a non-stack region', () => {
		expect(formatTargetName('left', 'Cam A', 'Cam B', { position: 2, total: 4 })).toBe(
			'Place Cam A left of Cam B'
		);
	});
});

describe('formatPlacedMessage', () => {
	it.each<[DropRegion, string]>([
		['left', 'Cam A placed left of Cam B.'],
		['right', 'Cam A placed right of Cam B.'],
		['top', 'Cam A placed above Cam B.'],
		['bottom', 'Cam A placed below Cam B.'],
		['center', 'Cam A swapped with Cam B.'],
		['stack', 'Cam A stacked with Cam B.']
	])('reports the %s region', (region, expected) => {
		expect(formatPlacedMessage(region, 'Cam A', 'Cam B')).toBe(expected);
	});
});

describe('formatReorderName', () => {
	it.each([
		{ position: 1, expected: 'Move Cam A to position 1 of 3' },
		{ position: 3, expected: 'Move Cam A to position 3 of 3' }
	])('names the move to position $position', ({ position, expected }) => {
		expect(formatReorderName('Cam A', { position, total: 3 })).toBe(expected);
	});
});

describe('formatReorderedMessage', () => {
	it.each([
		{ position: 1, expected: 'Cam A moved to position 1 of 3.' },
		{ position: 3, expected: 'Cam A moved to position 3 of 3.' }
	])('reports the move to position $position', ({ position, expected }) => {
		expect(formatReorderedMessage('Cam A', { position, total: 3 })).toBe(expected);
	});
});

describe('formatFloatName', () => {
	it('names the choice to float the pane', () => {
		expect(formatFloatName('Cam A')).toBe('Float Cam A');
	});
});

describe('formatFloatedMessage', () => {
	it('reports the floated pane', () => {
		expect(formatFloatedMessage('Cam A')).toBe('Floated Cam A.');
	});
});

describe('formatDockedMessage', () => {
	it.each<[DropRegion, string]>([
		['left', 'Docked Cam A left of Cam B.'],
		['right', 'Docked Cam A right of Cam B.'],
		['top', 'Docked Cam A above Cam B.'],
		['bottom', 'Docked Cam A below Cam B.'],
		['center', 'Docked Cam A swapped with Cam B.'],
		['stack', 'Docked Cam A stacked with Cam B.']
	])('reports the %s region', (region, expected) => {
		expect(formatDockedMessage(region, 'Cam A', 'Cam B')).toBe(expected);
	});
});

describe('missingMoveTriggerWarnings', () => {
	it.each([
		{
			type: 'pane',
			expected: 'Panes: a drag started in pane "Cam A", which has no Panes.MoveTrigger. '
		},
		{
			type: 'stack',
			expected:
				'Panes: a stack drag started in pane "Cam A", which has no Panes.MoveTrigger with target="stack". '
		},
		{
			type: 'float',
			expected:
				'Panes: a window drag started in pane "Cam A", which has no Panes.MoveTrigger with target="float". '
		}
	] as const)('names the pane and the trigger it lacks for a $type drag', ({ type, expected }) => {
		expect(missingMoveTriggerWarnings[type]('Cam A')).toContain(expected);
	});
});
