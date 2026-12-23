import { onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';

/** Rests the pointer on an element at the bottom of the page, so no field is hovered. */
export async function parkPointer() {
	const outside = document.createElement('div');
	outside.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 20px; height: 20px';
	document.body.append(outside);
	onTestFinished(() => outside.remove());
	await userEvent.hover(outside);
}
