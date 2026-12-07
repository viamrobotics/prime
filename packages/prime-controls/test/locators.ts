import { page } from 'vitest/browser';

export function queryInput(container: Element) {
	return container.querySelector('input')!;
}

export function queryListbox() {
	return document.querySelector('[role="listbox"]');
}

export function queryOption(name: string) {
	return page.getByRole('option', { name, exact: true });
}
