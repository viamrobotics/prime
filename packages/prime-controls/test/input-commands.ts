import type { Frame } from 'playwright';
import type { BrowserCommand } from 'vitest/node';

const CENTER: At = { x: '50%', y: '50%' };

const mouseMove: BrowserCommand<[selector: string, at?: At]> = async (
	{ page, frame },
	selector,
	at = CENTER
) => {
	const { x, y } = await measurePagePoint(await frame(), selector, at);
	await page.mouse.move(x, y);
};

const mouseDown: BrowserCommand<[]> = async ({ page }) => {
	await page.mouse.down();
};

const mouseUp: BrowserCommand<[]> = async ({ page }) => {
	await page.mouse.up();
};

const keyDown: BrowserCommand<[key: Modifier]> = async ({ page }, key) => {
	await page.keyboard.down(key);
};

const keyUp: BrowserCommand<[key: Modifier]> = async ({ page }, key) => {
	await page.keyboard.up(key);
};

export const inputCommands = { mouseMove, mouseDown, mouseUp, keyDown, keyUp };

// Pixels from the box's left or top edge, or a `'<n>%'` fraction of its width or height.
type Offset = number | `${number}%`;

interface At {
	x: Offset;
	y: Offset;
}

type Modifier = 'Alt' | 'Shift';

type InputCommands = {
	[Name in keyof typeof inputCommands]: (typeof inputCommands)[Name] extends BrowserCommand<
		infer Args
	>
		? (...args: Args) => Promise<void>
		: never;
};

function computeOffset(offset: Offset, size: number, scale: number) {
	return typeof offset === 'number' ? offset * scale : (Number.parseFloat(offset) / 100) * size;
}

// Scaled when the test iframe is scaled.
async function measurePagePoint(frame: Frame, selector: string, at: At) {
	const locator = frame.locator(selector);
	const box = await locator.boundingBox();
	if (!box) throw new Error(`No box for ${selector}`);
	const cssWidth = await locator.evaluate((element) => element.getBoundingClientRect().width);
	const scale = box.width / cssWidth;
	return {
		x: box.x + computeOffset(at.x, box.width, scale),
		y: box.y + computeOffset(at.y, box.height, scale)
	};
}

declare module 'vitest/browser' {
	// An interface, because augmentation merges into one and a type alias cannot.
	interface BrowserCommands extends InputCommands {}
}
