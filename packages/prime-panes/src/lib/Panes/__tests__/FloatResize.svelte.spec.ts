import { describe, expect, it, onTestFinished } from 'vitest';
import { commands, page } from 'vitest/browser';

import { moveInBox, readStoredRect, rectToStyle, renderWindow } from '../../../../test/floats.ts';
import type { Point } from '../../../../test/input-commands.ts';
import { floatIds } from '../../../../test/layouts.ts';
import type { FloatRect } from '../../layout.ts';

const FRAME_VIEWPORT = { width: 1000, height: 1400 };
const RECT: FloatRect = { x: 200, y: 150, width: 300, height: 200 };
const MINIMUM = { width: 120, height: 90 };

function queryWindow() {
	return page.getByFloatEntry(floatIds.entryA);
}

async function pressWindowAt(at: Point) {
	await commands.mouseMove(queryWindow().selector, at);
	await commands.mouseDown();
}

function waitForFrame() {
	return new Promise((resolve) => requestAnimationFrame(resolve));
}

describe('FloatResize', () => {
	it.each(['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'])(
		'renders a %s resize handle on a window',
		async (axis) => {
			renderWindow(RECT);

			await expect.element(page.getByFloatResize(floatIds.entryA, axis)).toBeInTheDocument();
		}
	);

	it('resizes from a corner with one write on release', async () => {
		const component = renderWindow(RECT);

		await pressWindowAt({ x: 299, y: 199 });
		await moveInBox({ x: 600, y: 450 });

		await expect
			.element(queryWindow())
			.toHaveStyle(rectToStyle({ ...RECT, width: 401, height: 301 }));

		expect(component.readWrites()).toBe(0);
		expect(readStoredRect(component)).toEqual(RECT);

		await commands.mouseUp();

		await expect
			.poll(() => readStoredRect(component))
			.toEqual({ ...RECT, width: 401, height: 301 });

		expect(component.readWrites()).toBe(1);
	});

	it.each([
		{
			handle: 'e',
			press: { x: 299, y: 100 },
			release: { x: 600, y: 300 },
			expected: { x: 200, y: 150, width: 401, height: 200 }
		},
		{
			handle: 's',
			press: { x: 150, y: 199 },
			release: { x: 400, y: 450 },
			expected: { x: 200, y: 150, width: 300, height: 301 }
		},
		{
			handle: 'ne',
			press: { x: 299, y: 1 },
			release: { x: 600, y: 100 },
			expected: { x: 200, y: 99, width: 401, height: 251 }
		},
		{
			handle: 'sw',
			press: { x: 1, y: 199 },
			release: { x: 150, y: 450 },
			expected: { x: 149, y: 150, width: 351, height: 301 }
		}
	])('resizes from $handle with one write on release', async ({ press, release, expected }) => {
		const component = renderWindow(RECT);

		await pressWindowAt(press);
		await moveInBox(release);
		await commands.mouseUp();

		await expect.poll(() => readStoredRect(component)).toEqual(expected);
		expect(component.readWrites()).toBe(1);
	});

	it('resizes from an edge that moves the position with one write on release', async () => {
		const component = renderWindow(RECT);

		await pressWindowAt({ x: 1, y: 100 });
		await moveInBox({ x: 101, y: 260 });
		await commands.mouseUp();

		await expect
			.poll(() => readStoredRect(component))
			.toEqual({ x: 100, y: 150, width: 400, height: 200 });

		expect(component.readWrites()).toBe(1);
	});

	it('writes nothing for a press on a handle that never moves', async () => {
		const component = renderWindow(RECT);

		await pressWindowAt({ x: 299, y: 199 });
		await commands.mouseUp();

		expect(component.readWrites()).toBe(0);
		await expect.element(queryWindow()).toHaveStyle(rectToStyle(RECT));
	});

	it('writes nothing when the pointer returns to where the press began', async () => {
		const component = renderWindow(RECT);

		await pressWindowAt({ x: 299, y: 199 });
		await moveInBox({ x: 600, y: 450 });
		await expect
			.element(queryWindow())
			.toHaveStyle(rectToStyle({ ...RECT, width: 401, height: 301 }));

		await moveInBox({ x: 499, y: 349 });
		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(RECT));
		expect(component.readWrites()).toBe(0);
	});

	it('stops an edge at the edge of the box', async () => {
		const component = renderWindow(RECT);

		await pressWindowAt({ x: 299, y: 100 });
		await moveInBox({ x: 900, y: 250 });
		await commands.mouseUp();

		await expect
			.poll(() => readStoredRect(component))
			.toEqual({ x: 200, y: 150, width: 600, height: 200 });
	});

	describe('minimum size', () => {
		it.each([
			{
				handle: 'se',
				press: { x: 299, y: 199 },
				release: { x: 20, y: 20 },
				expected: { x: 200, y: 150, width: 120, height: 90 }
			},
			{
				handle: 'nw',
				press: { x: 1, y: 1 },
				release: { x: 790, y: 590 },
				expected: { x: 380, y: 260, width: 120, height: 90 }
			},
			{
				handle: 'w',
				press: { x: 1, y: 100 },
				release: { x: 790, y: 250 },
				expected: { x: 380, y: 150, width: 120, height: 200 }
			},
			{
				handle: 'n',
				press: { x: 150, y: 1 },
				release: { x: 350, y: 590 },
				expected: { x: 200, y: 260, width: 300, height: 90 }
			}
		])(
			'stops a resize from $handle at the minimum and keeps the opposite edges',
			async ({ press, release, expected }) => {
				const component = renderWindow(RECT, { floatMinSize: () => MINIMUM });

				await pressWindowAt(press);
				await moveInBox(release);
				await expect.element(queryWindow()).toHaveStyle(rectToStyle(expected));
				await commands.mouseUp();

				await expect.poll(() => readStoredRect(component)).toEqual(expected);
				expect(component.readWrites()).toBe(1);
			}
		);

		it('draws a rect smaller than the minimum at the minimum and keeps the stored rect', async () => {
			const small = { x: 100, y: 100, width: 100, height: 80 };
			const component = renderWindow(small, { floatMinSize: () => ({ width: 200, height: 150 }) });

			await expect
				.element(queryWindow())
				.toHaveStyle(rectToStyle({ x: 100, y: 100, width: 200, height: 150 }));

			expect(readStoredRect(component)).toEqual(small);
			expect(component.readWrites()).toBe(0);
		});

		it('defaults the minimum to 160 by 120', async () => {
			renderWindow({ x: 100, y: 100, width: 100, height: 80 }, { usesPackageMinSize: true });

			await expect
				.element(queryWindow())
				.toHaveStyle(rectToStyle({ x: 100, y: 100, width: 160, height: 120 }));
		});

		it('draws no larger than the box when the minimum is larger than the box', async () => {
			renderWindow(RECT, { floatMinSize: () => ({ width: 1000, height: 700 }) });

			await expect
				.element(queryWindow())
				.toHaveStyle(rectToStyle({ x: 0, y: 0, width: 800, height: 600 }));
		});
	});

	it('snaps the window back when the binding vetoes the write', async () => {
		const component = renderWindow(RECT, { vetoesWrites: true });

		await pressWindowAt({ x: 299, y: 199 });
		await moveInBox({ x: 600, y: 450 });
		await expect
			.element(queryWindow())
			.toHaveStyle(rectToStyle({ ...RECT, width: 401, height: 301 }));

		await commands.mouseUp();

		await expect.element(queryWindow()).toHaveStyle(rectToStyle(RECT));
		expect(component.readWrites()).toBe(1);
		expect(readStoredRect(component)).toEqual(RECT);
	});

	describe('when the page changes size', () => {
		it('redraws the window clamped to a shrunken frame and writes nothing', async () => {
			const component = renderWindow({ x: 300, y: 200, width: 300, height: 200 });
			const frame = page.getByTestId('frame').element();

			frame.style.width = '500px';
			frame.style.height = '400px';

			await expect
				.element(queryWindow())
				.toHaveStyle(rectToStyle({ x: 200, y: 200, width: 300, height: 200 }));

			expect(component.readWrites()).toBe(0);
			expect(readStoredRect(component)).toEqual({ x: 300, y: 200, width: 300, height: 200 });
		});

		it('leaves the window alone when the viewport shrinks past it and writes nothing', async () => {
			const wide = { x: 100, y: 100, width: 700, height: 500 };
			const component = renderWindow(wide);
			onTestFinished(() => page.viewport(FRAME_VIEWPORT.width, FRAME_VIEWPORT.height));

			await page.viewport(600, 500);
			await expect.poll(() => window.innerWidth).toBe(600);
			await waitForFrame();

			await expect.element(queryWindow()).toHaveStyle(rectToStyle(wide));
			expect(component.readWrites()).toBe(0);
			expect(readStoredRect(component)).toEqual(wide);
		});
	});
});
