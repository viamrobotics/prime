import { describe, expect, it } from 'vitest';

import { findReorderStep, findTargetIndex } from '../tab-list-keys.ts';

const ALT_SHIFT = { altKey: true, shiftKey: true };

function buildKeyEvent(key: string, modifiers: Partial<Record<string, boolean>> = {}) {
	return {
		key,
		altKey: false,
		shiftKey: false,
		ctrlKey: false,
		metaKey: false,
		...modifiers
	};
}

describe('findTargetIndex', () => {
	it.each([
		['ArrowRight', 0, 3, 1],
		['ArrowRight', 2, 3, 0],
		['ArrowLeft', 2, 3, 1],
		['ArrowLeft', 0, 3, 2],
		['Home', 2, 3, 0],
		['End', 0, 3, 2],
		['ArrowRight', 0, 1, 0],
		['ArrowLeft', 0, 1, 0],
		['ArrowUp', 1, 3, undefined],
		['a', 1, 3, undefined]
	])('%s from %i of %i goes to %s', (key, index, count, expected) => {
		expect(findTargetIndex(key, index, count)).toBe(expected);
	});
});

describe('findReorderStep', () => {
	it.each([
		['Alt+Shift+ArrowLeft', buildKeyEvent('ArrowLeft', ALT_SHIFT), -1],
		['Alt+Shift+ArrowRight', buildKeyEvent('ArrowRight', ALT_SHIFT), 1],
		['ArrowRight alone', buildKeyEvent('ArrowRight'), undefined],
		['Alt+ArrowRight', buildKeyEvent('ArrowRight', { altKey: true }), undefined],
		['Shift+ArrowRight', buildKeyEvent('ArrowRight', { shiftKey: true }), undefined],
		[
			'Ctrl+Alt+Shift+ArrowRight',
			buildKeyEvent('ArrowRight', { ...ALT_SHIFT, ctrlKey: true }),
			undefined
		],
		[
			'Meta+Alt+Shift+ArrowLeft',
			buildKeyEvent('ArrowLeft', { ...ALT_SHIFT, metaKey: true }),
			undefined
		],
		['Alt+Shift+Home', buildKeyEvent('Home', ALT_SHIFT), undefined]
	])('%s gives %s', (_name, event, expected) => {
		expect(findReorderStep(event)).toBe(expected);
	});
});
