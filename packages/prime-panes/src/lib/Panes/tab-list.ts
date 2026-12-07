import type { HTMLAttributes } from 'svelte/elements';

import type { PaneNode } from '../layout.ts';

export const PREVIEW_ATTRIBUTES: HTMLAttributes<HTMLElement> = {
	'aria-hidden': true,
	inert: true,
	'data-tab-preview': '',
	class: 'inline-block rounded-sm bg-info-light px-2 py-1 text-info-dark'
};

export interface TabInsertion {
	index: number;
	panes: readonly PaneNode<unknown>[];
	/** The pane whose own tab leaves the strip while its preview shows. */
	liftedId?: string;
}

export interface TabSlot {
	key: string;
	pane: PaneNode<unknown>;
	isPreview: boolean;
}
