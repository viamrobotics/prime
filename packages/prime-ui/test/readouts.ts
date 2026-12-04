export function readOwner(container: Element) {
	return container.querySelector('[data-testid="owner"]')?.textContent;
}

export function readLog(container: Element) {
	return container.querySelector('[data-testid="log"]')?.textContent;
}

export function readIconPath(container: Element) {
	return container.querySelector('svg path')?.getAttribute('d');
}
