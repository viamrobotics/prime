export const SETTLE_FRAMES = 3;
const MAX_FRAMES = 120;

export function waitForFrame(): Promise<number> {
	return new Promise((resolve) => requestAnimationFrame(resolve));
}

export async function settleFrames(count: number): Promise<void> {
	for (let frame = 0; frame < count; frame++) await waitForFrame();
}

/**
 * Resolves once `read` returns the same value for `SETTLE_FRAMES` frames in a row, or after 120
 * frames.
 */
export async function waitUntilStable(read: () => string): Promise<void> {
	let quiet = 0;
	let previous = read();
	for (let frame = 0; frame < MAX_FRAMES && quiet < SETTLE_FRAMES; frame++) {
		await waitForFrame();
		const current = read();
		quiet = current === previous ? quiet + 1 : 0;
		previous = current;
	}
}
