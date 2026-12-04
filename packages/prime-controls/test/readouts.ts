export function readOwner(container: Element) {
	return container.querySelector('[data-testid="owner"]')?.textContent;
}
