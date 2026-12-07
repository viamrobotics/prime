import { getContext, setContext } from 'svelte';

import type { TabsMove } from './move.ts';

const TABS_TRIGGER_KEY = Symbol('TabsTrigger');

interface TabsTriggerOptions {
	labelId: string;
	canMovePrevious: () => boolean;
	canMoveNext: () => boolean;
	movePrevious: () => void;
	moveNext: () => void;
}

interface TabsTriggerContext {
	// The id of the span holding the tab's visible label, which names the tab's own controls.
	readonly labelId: string;
	readonly move: TabsMove;
}

export function provideTabsTrigger(options: TabsTriggerOptions): TabsTriggerContext {
	return setContext<TabsTriggerContext>(TABS_TRIGGER_KEY, {
		labelId: options.labelId,
		move: {
			get canMovePrevious() {
				return options.canMovePrevious();
			},
			get canMoveNext() {
				return options.canMoveNext();
			},
			movePrevious: options.movePrevious,
			moveNext: options.moveNext
		}
	});
}

export function useTabsTrigger(): TabsTriggerContext | undefined {
	return getContext<TabsTriggerContext | undefined>(TABS_TRIGGER_KEY);
}
