import type { Locator } from 'vitest/browser';

type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>;

export function measureBox(locator: Locator): Box {
	return locator.element().getBoundingClientRect().toJSON();
}
