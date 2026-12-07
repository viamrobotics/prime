export function queryButton(container: Element) {
	return container.querySelector('button')!;
}

export function queryInput(container: Element) {
	return container.querySelector('input')!;
}

export function queryGroup(container: Element) {
	return container.querySelector<HTMLElement>('[role="group"]')!;
}

export function queryRadioGroup(container: Element) {
	return container.querySelector<HTMLElement>('[role="radiogroup"]')!;
}

export function queryRadios(container: Element) {
	return [...container.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
}

export function queryDialog() {
	return document.querySelector<HTMLElement>('[role="dialog"]');
}

export function queryCloseButton() {
	return queryDialog()!.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!;
}

export function queryListbox() {
	return document.querySelector('[role="listbox"]');
}

export function queryMenu() {
	return document.querySelector<HTMLElement>('[role="menu"]');
}

export function queryMenus() {
	return [...document.querySelectorAll<HTMLElement>('[role="menu"]')];
}
