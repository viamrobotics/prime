import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import PaneMinSizePanes from '../../../../test/fixtures/PaneMinSizePanes.svelte';
import { ids } from '../../../../test/layouts.ts';

import type { PaneNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';

const DEFAULT_MIN_HEIGHT = '40px';

function querySeparator(index: number) {
	return page.getByRole('separator').nth(index);
}

function readPanels(index: number) {
	return querySeparator(index)
		.element()
		.getAttribute('aria-controls')!
		.split(' ')
		.map((id) => document.getElementById(id)!);
}

function readMinHeights(index: number) {
	return readPanels(index).map((panel) => getComputedStyle(panel).minHeight);
}

function readMinWidths(index: number) {
	return readPanels(index).map((panel) => getComputedStyle(panel).minWidth);
}

function computePaneMinSize(pane: PaneNode<PaneData>) {
	return pane.id === ids.mycam ? { width: 100, height: 200 } : { width: 120, height: 150 };
}

describe('SplitPanes paneMinSize', () => {
	it('keeps 2.5rem for every panel without paneMinSize', async () => {
		render(PaneMinSizePanes);

		await expect.element(querySeparator(0)).toBeVisible();
		expect(readMinHeights(0)).toEqual([DEFAULT_MIN_HEIGHT, DEFAULT_MIN_HEIGHT]);
	});

	it('sizes each side of a column split from its panes heights', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize: computePaneMinSize } });

		await expect.element(querySeparator(0)).toBeVisible();
		// The camera alone, and a row split of the time series beside a column of two panes.
		expect(readMinHeights(0)).toEqual(['200px', `${150 + 150}px`]);
	});

	it('sizes each side of a row split from its panes widths', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize: computePaneMinSize } });

		await expect.element(querySeparator(1)).toBeVisible();
		// The time series alone, and a column split of two panes of equal width.
		expect(readMinWidths(1)).toEqual(['120px', '120px']);
	});

	it('adds panes along the split and takes the larger across it', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize: () => ({ width: 100, height: 20 }) } });

		await expect.element(querySeparator(0)).toBeVisible();
		expect(readMinHeights(0)).toEqual(['20px', `${20 + 20}px`]);
	});
});
