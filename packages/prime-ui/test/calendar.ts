import { expect, vi } from 'vitest';

export function queryCalendar() {
	return document.querySelector('[role="dialog"], [role="grid"]');
}

export async function waitForDay(date: string) {
	let day: HTMLElement | null = null;
	await vi.waitFor(() => {
		day = document.querySelector<HTMLElement>(`[data-bits-day][data-value="${date}"]`);
		expect(day, `the day ${date} is in the calendar`).toBeTruthy();
	});

	return day!;
}
