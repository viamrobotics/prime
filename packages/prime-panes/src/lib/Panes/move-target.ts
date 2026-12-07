import type { DropRect, DropRegion, EdgeRegion } from '../drop-region.ts';

/** A region with no area, such as one hidden outside drags, still needs a spot for its mark. */
export const EMPTY_REGION_STRIP_PX = 32;

export const MARK_SELECTOR = '[data-move-button]:not([data-move-button="center"])';

export const MARK_BUTTONS = [
	{
		region: 'stack',
		buttonClasses:
			'left-1/2 h-6 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center',
		barClasses: 'h-1 w-8'
	},
	{
		region: 'left',
		buttonClasses: 'top-1/2 left-0 h-12 w-6 -translate-y-1/2 items-center justify-start pl-2',
		barClasses: 'h-8 w-1'
	},
	{
		region: 'right',
		buttonClasses: 'top-1/2 right-0 h-12 w-6 -translate-y-1/2 items-center justify-end pr-2',
		barClasses: 'h-8 w-1'
	},
	{
		region: 'top',
		buttonClasses: 'left-1/2 h-6 w-12 -translate-x-1/2 items-start justify-center pt-2',
		barClasses: 'h-1 w-8'
	},
	{
		region: 'bottom',
		buttonClasses: 'bottom-0 left-1/2 h-6 w-12 -translate-x-1/2 items-end justify-center pb-2',
		barClasses: 'h-1 w-8'
	}
] as const satisfies readonly {
	region: Exclude<DropRegion, 'center'>;
	buttonClasses: string;
	barClasses: string;
}[];

/** The mark of the region's side sits just inside the region's inner edge, clear of the region. */
export const innerEdgeStyleBySide = {
	top: ({ top, height }) => `top: ${top + height}px`,
	left: ({ left, width }) => `left: ${left + width}px`,
	bottom: ({ top }) => `bottom: calc(100% - ${top}px)`,
	right: ({ left }) => `right: calc(100% - ${left}px)`
} as const satisfies Record<EdgeRegion, (box: DropRect) => string>;

export interface Press {
	region: DropRegion;
	index: number | undefined;
	isTouch: boolean;
}

export interface StackPlacement {
	box: DropRect;
	side: EdgeRegion;
}
