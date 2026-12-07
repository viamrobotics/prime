export const MINUTE = 60_000;
export const START = Date.parse('2026-01-01T00:00:00Z');

const utcClock = new Intl.DateTimeFormat('en-US', {
	timeZone: 'UTC',
	hour: '2-digit',
	minute: '2-digit',
	hour12: false
});

export function formatUtc(value: Date): string {
	return utcClock.format(value);
}
