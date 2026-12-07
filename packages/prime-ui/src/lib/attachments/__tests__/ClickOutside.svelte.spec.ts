import { describe, expect, it, vi, type Mock } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import ClickOutsideHost from './fixtures/ClickOutsideHost.svelte';

function queryByTestId(testId: string) {
	return document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
}

function readPressedTestIds(onoutside: Mock<(event: PointerEvent) => void>) {
	return onoutside.mock.calls.map(([event]) => (event.target as HTMLElement).dataset.testid);
}

function isExcluded(target: HTMLElement) {
	return target.dataset.testid === 'excluded';
}

describe('clickOutside', () => {
	it('runs the handler with the pointerdown of a press outside the element', async () => {
		const onoutside = vi.fn<(event: PointerEvent) => void>();
		render(ClickOutsideHost, { onoutside });

		await userEvent.click(queryByTestId('outside')!);

		await vi.waitFor(() => expect(readPressedTestIds(onoutside)).toEqual(['outside']));
		expect(onoutside.mock.calls[0]![0].type).toBe('pointerdown');
	});

	it('ignores a press inside the element', async () => {
		const onoutside = vi.fn<(event: PointerEvent) => void>();
		render(ClickOutsideHost, { onoutside });

		await userEvent.click(queryByTestId('inner')!);
		await userEvent.click(queryByTestId('outside')!);

		await vi.waitFor(() => expect(readPressedTestIds(onoutside)).toEqual(['outside']));
	});

	it('ignores a press inside a portal the element opens', async () => {
		const onoutside = vi.fn<(event: PointerEvent) => void>();
		render(ClickOutsideHost, { onoutside });
		await userEvent.click(queryByTestId('trigger')!);
		await vi.waitFor(() => expect(queryByTestId('portaled')).not.toBeNull());

		await userEvent.click(queryByTestId('portaled')!);
		await userEvent.click(queryByTestId('outside')!);

		await vi.waitFor(() => expect(readPressedTestIds(onoutside)).toEqual(['outside']));
	});

	it('ignores a press on a target exclude accepts', async () => {
		const onoutside = vi.fn<(event: PointerEvent) => void>();
		render(ClickOutsideHost, { onoutside, exclude: isExcluded });

		await userEvent.click(queryByTestId('excluded')!);
		await userEvent.click(queryByTestId('outside')!);

		await vi.waitFor(() => expect(readPressedTestIds(onoutside)).toEqual(['outside']));
	});
});
