import { onTestFinished } from 'vitest';

/** Removes `Element.prototype.moveBefore` for the current test, as in a browser that lacks it. */
export function withoutMoveBefore(): void {
	const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'moveBefore');
	Reflect.deleteProperty(Element.prototype, 'moveBefore');
	onTestFinished(() => {
		if (descriptor) Object.defineProperty(Element.prototype, 'moveBefore', descriptor);
	});
}
