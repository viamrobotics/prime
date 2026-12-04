import { onTestFinished } from 'vitest';

export function addExternalLabel(text: string) {
	const element = document.createElement('span');
	element.id = 'external-label';
	element.textContent = text;
	document.body.append(element);
	onTestFinished(() => element.remove());
	return element.id;
}
