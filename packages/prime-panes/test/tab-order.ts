import type { Locator } from 'vitest/browser';

export function readTabOrder(strip: Locator): (string | undefined)[] {
	return strip
		.getByTabSlot()
		.elements()
		.map((element) =>
			element.hasAttribute('data-tab-preview')
				? `preview ${element.textContent?.trim()}`
				: element.textContent?.trim()
		);
}
