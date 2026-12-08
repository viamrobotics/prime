/**
 * Moves `node` to the end of `parent`. `moveBefore` keeps focus, iframe documents, and running
 * animations through the move, and the `appendChild` fallback loses them. Both keep a canvas's
 * rendering context.
 */
export function placeNode(parent: Element, node: Element): void {
	if (node.parentNode === parent) return;

	// `moveBefore` throws across trees, such as from a detached element into the page.
	if ('moveBefore' in parent && parent.getRootNode() === node.getRootNode()) {
		parent.moveBefore(node, null);
	} else {
		parent.appendChild(node);
	}
}
