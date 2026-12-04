import { expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

export async function openSelect(container: HTMLElement) {
	await userEvent.click(container.querySelector('button')!);
	await vi.waitFor(() =>
		expect(document.querySelector('[role="option"]'), 'options rendered').not.toBeNull()
	);

	return [...document.querySelectorAll('[role="option"]')];
}

export async function waitForOption(label: string) {
	let option: Element | undefined;
	await vi.waitFor(() => {
		option = [...document.querySelectorAll('[role="option"]')].find((candidate) =>
			candidate.textContent?.includes(label)
		);

		expect(option, `an option labeled ${label} is listed`).toBeTruthy();
	});

	return option!;
}
