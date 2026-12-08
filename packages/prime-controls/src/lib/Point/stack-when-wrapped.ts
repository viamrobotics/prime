/**
 * Sets `data-stacked` on the element after `sentinel` while that row's children wrap onto more
 * than one line, so any wrap stacks them all. The sentinel must have no height, so stacking never
 * resizes what the observer watches. Returns the cleanup, which also clears `data-stacked`.
 */
export function stackWhenWrapped(sentinel: HTMLElement) {
	const row = sentinel.nextElementSibling as HTMLElement;

	function restack() {
		row.removeAttribute('data-stacked');
		const tops = new Set(Array.from(row.children, (column) => column.getBoundingClientRect().top));
		row.toggleAttribute('data-stacked', tops.size > 1);
	}

	const resizes = new ResizeObserver(restack);
	resizes.observe(sentinel);
	const contents = new MutationObserver(restack);
	contents.observe(row, { subtree: true, childList: true, characterData: true });
	document.fonts.addEventListener('loadingdone', restack);

	return () => {
		resizes.disconnect();
		contents.disconnect();
		document.fonts.removeEventListener('loadingdone', restack);
		row.removeAttribute('data-stacked');
	};
}
