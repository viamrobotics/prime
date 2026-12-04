import type { SplitDirection, SplitKey } from '../layout.ts';

export const PANEL_MIN_SIZE = '2.5rem';
export const RESIZE_HANDLE_LABEL = 'Resize panes';
export const FIRST = 'first' satisfies SplitKey;
export const SECOND = 'second' satisfies SplitKey;
export const RESIZE_TRIGGER_ID = `${FIRST}:${SECOND}` as const;
export const MIN_RATIO_CHANGE = 0.0001;
export const PERCENT = 100;

export const ORIENTATION_BY_DIRECTION: Record<SplitDirection, Orientation> = {
	row: 'horizontal',
	column: 'vertical'
};

export const TRIGGER_CLASSES_BY_ORIENTATION: Record<Orientation, string> = {
	horizontal: '-mx-1 w-2 after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2',
	vertical: '-my-1 h-2 after:inset-x-0 after:top-1/2 after:h-0.5 after:-translate-y-1/2'
};

type Orientation = 'horizontal' | 'vertical';
