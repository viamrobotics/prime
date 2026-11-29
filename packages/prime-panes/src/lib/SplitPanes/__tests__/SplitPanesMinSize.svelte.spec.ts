import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import PaneMinSizePanes from '../../../../test/fixtures/PaneMinSizePanes.svelte';
import { ids } from '../../../../test/layouts.ts';

import type { PaneNode } from '../../layout.ts';
import type { PaneData } from '../../../../test/layouts.ts';

const DEFAULT_MIN_HEIGHT = '40px';

const separator = (index: number) => page.getByRole('separator').nth(index);
const panelsOf = (index: number) =>
	separator(index)
		.element()
		.getAttribute('aria-controls')!
		.split(' ')
		.map((id) => document.getElementById(id)!);
const minHeights = (index: number) =>
	panelsOf(index).map((panel) => getComputedStyle(panel).minHeight);
const minWidths = (index: number) =>
	panelsOf(index).map((panel) => getComputedStyle(panel).minWidth);

const paneMinSize = (pane: PaneNode<PaneData>) =>
	pane.id === ids.mycam ? { width: 100, height: 200 } : { width: 120, height: 150 };

describe('SplitPanes paneMinSize', () => {
	it('keeps 2.5rem for every panel without paneMinSize', async () => {
		render(PaneMinSizePanes);

		await expect.element(separator(0)).toBeVisible();
		expect(minHeights(0)).toEqual([DEFAULT_MIN_HEIGHT, DEFAULT_MIN_HEIGHT]);
	});

	it('sizes each side of a column split from its panes heights', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize } });

		await expect.element(separator(0)).toBeVisible();
		// The camera alone, and a row split of the time series beside a column of two panes.
		expect(minHeights(0)).toEqual(['200px', `${150 + 150}px`]);
	});

	it('sizes each side of a row split from its panes widths', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize } });

		await expect.element(separator(1)).toBeVisible();
		// The time series alone, and a column split of two panes of equal width.
		expect(minWidths(1)).toEqual(['120px', '120px']);
	});

	it('adds panes along the split and takes the larger across it', async () => {
		render(PaneMinSizePanes, { props: { paneMinSize: () => ({ width: 100, height: 20 }) } });

		await expect.element(separator(0)).toBeVisible();
		expect(minHeights(0)).toEqual(['20px', `${20 + 20}px`]);
	});
});
