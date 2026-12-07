import { INTERACTIVE_DESCENDANT_SELECTOR } from '../interactive-descendant.ts';

type Focusable = HTMLElement | SVGElement;

/** The elements inside `container` that Tab stops on, in document order. */
export function queryTabbables(container: Element): Focusable[] {
	return [...container.querySelectorAll(INTERACTIVE_DESCENDANT_SELECTOR)].filter(isTabbable);
}

/**
 * The first Tab stop after `anchor` in document order, outside both `anchor` and `skipped`.
 *
 * @param skipped A subtree to pass over, such as a portaled panel that sits later in the document.
 */
export function findNextTabbable(anchor: Element, skipped: Element): Focusable | undefined {
	return queryTabbables(anchor.ownerDocument.body).find(
		(element) =>
			Boolean(anchor.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) &&
			!anchor.contains(element) &&
			!skipped.contains(element)
	);
}

/** The element whose `aria-controls` names `panel`'s id, or `null` when the document has none. */
export function queryTrigger(panel: HTMLElement) {
	return panel.ownerDocument.querySelector<HTMLElement>(
		`[aria-controls="${CSS.escape(panel.id)}"]`
	);
}

function isTabbable(element: Element): element is Focusable {
	return (
		(element instanceof HTMLElement || element instanceof SVGElement) &&
		element.tabIndex >= 0 &&
		!element.matches(':disabled') &&
		element.closest('[inert]') === null &&
		element.checkVisibility({ visibilityProperty: true })
	);
}
