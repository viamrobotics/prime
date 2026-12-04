import { page } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

export function queryButton(name: string): Locator {
	return page.getByRole('button', { name, exact: true });
}

export function queryMoveTrigger(label: string): Locator {
	return queryButton(`Move ${label}`);
}

export function queryTab(name: string): Locator {
	return page.getByRole('tab', { name, exact: true });
}

export function queryStrip(paneId: string): Locator {
	return page.getByPane(paneId).getByRole('tablist');
}

export function queryFirstStrip(): Locator {
	return page.getByRole('tablist').first();
}

export function queryLastStrip(): Locator {
	return page.getByRole('tablist').last();
}

export function queryDestination(name: string): Locator {
	return page.getByRole('group', { name, exact: true });
}

export function queryDestinations(moving: string): Locator {
	return page.getByRole('group', { name: new RegExp(`^Move ${moving} to `) });
}
