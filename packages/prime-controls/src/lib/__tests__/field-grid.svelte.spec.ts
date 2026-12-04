import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import '../../../test/tailwind.css';
import FieldGridStack from './fixtures/FieldGridStack.svelte';
import PanelStack from './fixtures/PanelStack.svelte';

const GRID_WIDTH = 400;
const COLUMN_GAP = 8;

function measureLeft(element: Element) {
	return element.getBoundingClientRect().left;
}

function queryFrame(name: string) {
	return page.getByRole('spinbutton', { name, exact: true }).element().parentElement!;
}

function measureControlLefts() {
	return {
		RPM: measureLeft(queryFrame('RPM')),
		Offset: measureLeft(queryFrame('Offset')),
		Power: measureLeft(page.getByRole('slider', { name: 'Power' }).element()),
		Note: measureLeft(page.getByRole('textbox').element()),
		Mode: measureLeft(page.getByRole('radiogroup', { name: 'Mode' }).element()),
		Unnamed: measureLeft(queryFrame('Unnamed'))
	};
}

describe('field-grid', () => {
	it('starts every control at the right edge of the widest label', async () => {
		render(FieldGridStack, { props: { longLabel: 'Revolutions per minute' } });
		await document.fonts.ready;

		const lefts = measureControlLefts();
		const labelRight = page
			.getByText('Revolutions per minute')
			.element()
			.getBoundingClientRect().right;

		expect(new Set(Object.values(lefts)), JSON.stringify(lefts)).toEqual(new Set([lefts.RPM]));
		expect(lefts.RPM, 'the 8 px column gap after the widest label').toBeCloseTo(
			labelRight + COLUMN_GAP,
			0
		);
	});

	it('caps the label column at 40% of the grid and wraps a longer label', async () => {
		render(FieldGridStack, {
			props: { longLabel: 'A label far too long to sit on one line beside its text field' }
		});

		await document.fonts.ready;

		const grid = page.getByTestId('grid').element().getBoundingClientRect();
		const label = page
			.getByText(/^A label far too long/u)
			.element()
			.getBoundingClientRect();

		expect(
			measureLeft(queryFrame('RPM')) - grid.left,
			'the 40% label column plus the 8 px gap'
		).toBeCloseTo(GRID_WIDTH * 0.4 + COLUMN_GAP, 0);

		expect(label.height, 'the long label wraps onto more than one 16 px line').toBeGreaterThan(16);
	});

	it('starts the frame of a field with an action at the x of a field without one', async () => {
		render(FieldGridStack, { props: { longLabel: 'Note' } });
		await document.fonts.ready;

		expect(measureLeft(queryFrame('Offset'))).toBe(measureLeft(queryFrame('RPM')));
	});

	it("joins a field's action to its frame, on the frame's row", async () => {
		render(FieldGridStack, { props: { longLabel: 'Note' } });
		await document.fonts.ready;

		const offset = queryFrame('Offset').getBoundingClientRect();
		const reset = page
			.getByRole('button', { name: 'Reset offset' })
			.element()
			.getBoundingClientRect();

		expect(reset.left, 'the action overlaps the frame border').toBe(offset.right - 1);
		expect(reset.top, 'the action sits on the frame row').toBeLessThan(offset.bottom);
	});

	it("keeps a slider's readout in the control column, on the slider's row", async () => {
		render(FieldGridStack, { props: { longLabel: 'Note' } });
		await document.fonts.ready;

		const range = page.getByRole('slider', { name: 'Power' }).element().getBoundingClientRect();
		const readout = queryFrame('Power').getBoundingClientRect();

		expect(readout.left, 'the readout follows the range').toBeGreaterThan(range.right);
		expect(readout.top, 'the readout sits on the range row').toBeLessThan(range.bottom);
	});

	it('spans a child that is not a field row across both columns', async () => {
		render(FieldGridStack, { props: { longLabel: 'Note' } });
		await document.fonts.ready;

		const grid = page.getByTestId('grid').element().getBoundingClientRect();
		const note = page.getByText('A note that spans the grid').element().getBoundingClientRect();

		expect(note.left).toBe(grid.left);
		expect(note.width).toBe(GRID_WIDTH);
	});

	it('lines up the fields a Panel stacks', async () => {
		render(PanelStack);
		await document.fonts.ready;

		expect(measureLeft(queryFrame('RPM'))).toBe(measureLeft(page.getByRole('textbox').element()));
	});

	it('lines up the fields a Folder stacks', async () => {
		render(PanelStack);
		await document.fonts.ready;

		expect(measureLeft(queryFrame('Gain'))).toBe(measureLeft(queryFrame('Zero offset')));
	});
});
