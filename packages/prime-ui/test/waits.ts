export function waitForFrame() {
	return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

export function waitForTimers() {
	return new Promise((resolve) => setTimeout(resolve));
}
