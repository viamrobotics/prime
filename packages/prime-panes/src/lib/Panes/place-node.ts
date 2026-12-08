/**
 * Moves `node` to the end of `parent`. `moveBefore` keeps focus, scroll offsets, iframe documents,
 * and running animations through the move. The `appendChild` fallback loses them, so it restores
 * the scroll offsets inside `node` and puts focus back on the element that held it. Both keep a
 * canvas's rendering context.
 */
export function placeNode(parent: Element, node: Element): void {
	if (node.parentNode === parent) return;

	// `moveBefore` throws across trees, such as from a detached element into the page.
	if ('moveBefore' in parent && parent.getRootNode() === node.getRootNode()) {
		parent.moveBefore(node, null);
		return;
	}

	const focused = node.ownerDocument.activeElement;
	const refocused = focused instanceof HTMLElement && node.contains(focused) ? focused : undefined;
	const offsets = recordScrollOffsets(node);
	parent.appendChild(node);
	for (const { element, top, left } of offsets)
		element.scrollTo({ top, left, behavior: 'instant' });
	refocused?.focus({ preventScroll: true });
}

function recordScrollOffsets(node: Element) {
	return [node, ...node.querySelectorAll('*')]
		.filter((element) => element.scrollTop !== 0 || element.scrollLeft !== 0)
		.map((element) => ({ element, top: element.scrollTop, left: element.scrollLeft }));
}
