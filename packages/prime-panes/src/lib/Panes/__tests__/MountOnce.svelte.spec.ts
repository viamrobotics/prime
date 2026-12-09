import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import { ids } from '../../../../test/layouts.ts';
import type { PaneData } from '../../../../test/layouts.ts';
import MountCountPanes from '../../../../test/fixtures/MountCountPanes.svelte';
import { withoutMoveBefore } from '../../../../test/without-move-before.ts';
import { floatPane } from '../../FloatPanes/float-tree.ts';
import type { LayoutNode } from '../../layout.ts';
import { movePane, moveStack, reorderPane, selectPane, stackPanes, swapPanes } from '../../tree.ts';

type Transform = (root: LayoutNode<PaneData> | undefined) => LayoutNode<PaneData> | undefined;

const FLOAT_RECT = { x: 20, y: 20, width: 200, height: 160 };
const PANE_IDS = [ids.mycam, ids.mytimeseries, ids.mysensor, ids.mycam2];
const ONCE_EACH = Object.fromEntries(PANE_IDS.map((id) => [id, 1]));

const stackCamera: Transform = (root) => stackPanes(root, ids.mytimeseries, ids.mycam, 'stacked');
const floatCamera: Transform = (root) => floatPane(root, ids.mycam, FLOAT_RECT, 'entry', 'float');

const rearrangements: [string, Transform[]][] = [
	['move', [(root) => movePane(root, ids.mycam, ids.mycam2, 'row', 'second', 'moved')]],
	['swap', [(root) => swapPanes(root, ids.mycam, ids.mysensor)]],
	['stack', [stackCamera]],
	[
		'unstack',
		[stackCamera, (root) => movePane(root, ids.mycam, ids.mysensor, 'row', 'first', 'unstacked')]
	],
	['tab switch', [stackCamera, (root) => selectPane(root, ids.mytimeseries)]],
	['reorder', [stackCamera, (root) => reorderPane(root, ids.mycam, 0)]],
	['float', [floatCamera]],
	[
		'dock',
		[floatCamera, (root) => movePane(root, ids.mycam, ids.mysensor, 'column', 'second', 'docked')]
	]
];

function queryNote(label: string) {
	return page.getByRole('textbox', { name: `Note for ${label}`, exact: true, includeHidden: true });
}

describe('Panes: pane content across rearrangements', () => {
	it.each(rearrangements)('mounts every pane once across a %s', async (_, transforms) => {
		const { component } = render(MountCountPanes);
		await expect.element(queryNote('Camera')).toBeVisible();

		for (const transform of transforms) component.apply(transform);

		await expect.element(queryNote('Camera')).toBeInTheDocument();
		expect(component.readMounts()).toEqual(ONCE_EACH);
	});

	it.each(rearrangements)('keeps every pane in the page across a %s', async (_, transforms) => {
		const { component } = render(MountCountPanes);
		await expect.element(queryNote('Camera')).toBeVisible();

		for (const transform of transforms) component.apply(transform);

		await expect.element(queryNote('Camera')).toBeInTheDocument();
		expect(component.readDisconnects()).toEqual({});
	});

	it('keeps focus in a pane that moves', async () => {
		const { component } = render(MountCountPanes);
		queryNote('Camera').element().focus();

		component.apply((root) => movePane(root, ids.mycam, ids.mycam2, 'row', 'second', 'moved'));

		await expect.element(queryNote('Camera')).toHaveFocus();
	});

	it('keeps the scroll position of a pane that floats', async () => {
		const { component } = render(MountCountPanes);
		const scroller = page.getByScroller(ids.mycam);
		await expect.element(scroller).toBeVisible();
		scroller.element().scrollTop = 120;

		component.apply(floatCamera);

		await expect.element(queryNote('Camera')).toBeVisible();
		expect(scroller.element().scrollTop).toBe(120);
	});

	it('keeps the scroll position of a hidden tab when its stack moves', async () => {
		const { component } = render(MountCountPanes);
		component.apply(stackCamera);
		component.apply((root) => selectPane(root, ids.mycam));
		const scroller = page.getByScroller(ids.mycam);
		await expect.element(scroller).toBeVisible();
		scroller.element().scrollTop = 120;
		component.apply((root) => selectPane(root, ids.mytimeseries));

		component.apply((root) => moveStack(root, 'stacked', ids.mycam2, 'row', 'second', 'moved'));

		component.apply((root) => selectPane(root, ids.mycam));
		await expect.element(scroller).toBeVisible();
		expect(scroller.element().scrollTop).toBe(120);
	});

	it('keeps the scroll position of a pane that floats in a browser without moveBefore', async () => {
		withoutMoveBefore();
		const { component } = render(MountCountPanes);
		const scroller = page.getByScroller(ids.mycam);
		await expect.element(scroller).toBeVisible();
		scroller.element().scrollTop = 120;

		component.apply(floatCamera);

		await expect.element(queryNote('Camera')).toBeVisible();
		expect(scroller.element().scrollTop).toBe(120);
	});

	it('keeps the scroll position of a hidden tab when its stack moves in a browser without moveBefore', async () => {
		withoutMoveBefore();
		const { component } = render(MountCountPanes);
		component.apply(stackCamera);
		component.apply((root) => selectPane(root, ids.mycam));
		const scroller = page.getByScroller(ids.mycam);
		await expect.element(scroller).toBeVisible();
		scroller.element().scrollTop = 120;
		component.apply((root) => selectPane(root, ids.mytimeseries));

		component.apply((root) => moveStack(root, 'stacked', ids.mycam2, 'row', 'second', 'moved'));

		component.apply((root) => selectPane(root, ids.mycam));
		await expect.element(scroller).toBeVisible();
		expect(scroller.element().scrollTop).toBe(120);
	});
});
