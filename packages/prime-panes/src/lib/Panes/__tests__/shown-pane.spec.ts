import { describe, expect, it } from 'vitest';

import type { StackNode } from '../../layout.ts';
import { findShownPaneId } from '../shown-pane.ts';

function buildStackWithActiveId(activeId: string): StackNode<null> {
	return {
		type: 'stack',
		id: 'cameras',
		activeId,
		panes: [
			{ type: 'pane', id: 'cam-a', data: null },
			{ type: 'pane', id: 'cam-b', data: null }
		]
	};
}

describe('findShownPaneId', () => {
	it('returns the activeId when it names one of the stack panes', () => {
		expect(findShownPaneId(buildStackWithActiveId('cam-b'))).toBe('cam-b');
	});

	it('returns the first pane when the activeId names none of the stack panes', () => {
		expect(findShownPaneId(buildStackWithActiveId('gone'))).toBe('cam-a');
	});
});
