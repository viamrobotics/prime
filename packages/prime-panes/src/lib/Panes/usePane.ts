import { getContext, setContext } from 'svelte';

import type { PaneNode } from '../layout.ts';

import type { DragPoint } from './drag.svelte.ts';
import type { DragSource } from './drag-source.ts';
import type { TabInsertion } from './tab-list.ts';

const PANE_KEY = Symbol('pane');

export interface PaneContext extends PaneActions {
	readonly paneId: string;
	readonly stack: PaneStack | undefined;
	readonly moveInsertion: TabInsertion | undefined;
	readonly isDragArmed: boolean;
	readonly hasTabList: boolean;
}

interface PaneStack {
	panes: PaneNode<unknown>[];
	activeId: string;
}

interface PaneActions {
	isMoving: (source: DragSource) => boolean;
	buildSource: (type: DragSource['type']) => DragSource;
	holdDrag: (source: DragSource) => void;
	armDrag: (source: DragSource) => void;
	disarmDrag: () => void;
	startDrag: (point: DragPoint, origin: DragPoint) => boolean;
	moveDrag: (point: DragPoint) => void;
	finishDrag: () => void;
	cancelDrag: () => void;
	setDragShift: (isHeld: boolean) => void;
	toggleMove: (source: DragSource) => void;
	registerMoveTrigger: (trigger: HTMLElement, target: DragSource['type']) => () => void;
	registerTabList: (tabList: HTMLElement) => () => void;
	/** Its rect is where a drop stacks onto this pane. */
	registerDropRegion: (region: HTMLElement) => () => void;
	/** Its rect sets this pane's edge and center regions. */
	registerBody: (body: HTMLElement) => () => void;
	registerPanel: () => () => void;
	formatTabId: (paneId: string) => string;
	formatPanelId: (paneId: string) => string;
	select: (paneId: string) => void;
	reorder: (paneId: string, index: number) => void;
}

interface PaneOptions extends PaneActions {
	paneId: () => string;
	stack: () => PaneStack | undefined;
	moveInsertion: () => TabInsertion | undefined;
	isDragArmed: () => boolean;
	hasTabList: () => boolean;
}

export function providePane({
	paneId,
	stack,
	moveInsertion,
	isDragArmed,
	hasTabList,
	...actions
}: PaneOptions): PaneContext {
	return setContext<PaneContext>(PANE_KEY, {
		get paneId() {
			return paneId();
		},
		get stack() {
			return stack();
		},
		get moveInsertion() {
			return moveInsertion();
		},
		get isDragArmed() {
			return isDragArmed();
		},
		get hasTabList() {
			return hasTabList();
		},
		...actions
	});
}

export function usePane(): PaneContext {
	return getContext<PaneContext>(PANE_KEY);
}
