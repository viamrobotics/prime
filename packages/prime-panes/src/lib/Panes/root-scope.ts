import type { Attachment } from 'svelte/attachments';

const rootElements = new WeakSet<Node>();

/** Marks a `Panes` root, so a handler above a nested root can tell the two roots' DOM apart. */
export const markAsRoot: Attachment<Element> = (element) => {
	rootElements.add(element);
	return () => rootElements.delete(element);
};

/**
 * A target inside a root nested in `owner`'s root is foreign to `owner`, even if the nested root
 * does not stop its events.
 */
export function isInSameRoot(target: EventTarget | null, owner: EventTarget | null) {
	return findNearestRoot(target) === findNearestRoot(owner);
}

function findNearestRoot(target: EventTarget | null) {
	let node = target instanceof Node ? target : null;
	while (node && !rootElements.has(node)) node = node.parentNode;
	return node;
}
