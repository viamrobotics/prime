import { expect, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import { queryButton, queryMoveTrigger } from './locators.ts';

export function readAnnouncement(): string | null {
	return page.getByRole('status').element().textContent;
}

export function readLabels(locator: Locator): (string | null)[] {
	return locator.elements().map((element) => element.getAttribute('aria-label'));
}

export function readPressedStates(): (string | null)[] {
	return page
		.getByRole('button', { name: /^Move / })
		.elements()
		.map((button) => button.getAttribute('aria-pressed'));
}

export function startMoveWithClick(): Promise<void> {
	return userEvent.click(queryMoveTrigger('Camera'));
}

export async function startMoveWithKeyboard(label: string): Promise<void> {
	queryMoveTrigger(label).element().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByMovingPane()).toHaveFocus();
}

export async function startMoveOnFirstDestination(): Promise<void> {
	await startMoveWithKeyboard('Camera');
	await userEvent.keyboard('{Tab}{Tab}');
	await expect.element(queryButton('Swap Camera with Time series')).toHaveFocus();
}

export function recordDefaultPrevented(): boolean[] {
	const results: boolean[] = [];
	const controller = new AbortController();
	onTestFinished(() => controller.abort());
	window.addEventListener('keydown', (event) => results.push(event.defaultPrevented), {
		signal: controller.signal
	});
	return results;
}
