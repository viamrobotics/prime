import type { Attachment } from 'svelte/attachments';

import { INTERACTIVE_DESCENDANT_SELECTOR } from '../interactive-descendant.ts';

export const BUTTON_ONLY_ATTRIBUTES = {
	type: undefined,
	disabled: undefined,
	tabindex: undefined,
	'aria-describedby': undefined,
	onfocus: undefined,
	onblur: undefined
};

export type FocusHandlers = Partial<
	Record<'onfocus' | 'onblur' | 'onfocusin' | 'onfocusout', (event: FocusEvent) => void>
>;

// aria-describedby on the span would name nothing: the span is not what a screen reader focuses.
export function describeFocusable(describedBy: unknown): Attachment<HTMLSpanElement> {
	return (span) => {
		const contentId = typeof describedBy === 'string' ? describedBy : undefined;
		const target = contentId ? span.querySelector(INTERACTIVE_DESCENDANT_SELECTOR) : null;
		if (!target || !contentId) return;

		const existing = target.getAttribute('aria-describedby');
		target.setAttribute('aria-describedby', existing ? `${existing} ${contentId}` : contentId);

		return () => {
			const remaining = (target.getAttribute('aria-describedby') ?? '')
				.split(' ')
				.filter((token) => token && token !== contentId)
				.join(' ');

			if (remaining) target.setAttribute('aria-describedby', remaining);
			else target.removeAttribute('aria-describedby');
		};
	};
}
