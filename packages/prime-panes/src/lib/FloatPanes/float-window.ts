import type { FloatRect } from '../layout.ts';
import type { ResizeAxis } from './float-resize.ts';

export const HANDLE_CLASSES: Record<ResizeAxis, string> = {
	n: 'h-2',
	s: 'h-2',
	e: 'w-2',
	w: 'w-2',
	ne: 'size-4',
	nw: 'size-4',
	se: 'size-4',
	sw: 'size-4'
};

export interface ResizeStart {
	axis: ResizeAxis;
	rect: FloatRect;
}

/**
 * Copies only the string-keyed props. In the browser, zag's normalizer applies `style` through a
 * symbol-keyed attachment, which a `style` key cannot blank.
 */
export function omitAttachments<TProps extends object>(props: TProps): TProps {
	return Object.fromEntries(Object.entries(props)) as TProps;
}
