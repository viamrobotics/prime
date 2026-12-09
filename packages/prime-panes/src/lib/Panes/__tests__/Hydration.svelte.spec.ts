import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, hydrate, unmount } from 'svelte';
import { commands, page } from 'vitest/browser';

import { ids } from '../../../../test/layouts.ts';
import MountCountPanes from '../../../../test/fixtures/MountCountPanes.svelte';
import { movePane } from '../../tree.ts';

const FIXTURE_PATH = '/test/fixtures/MountCountPanes.svelte';
const ONCE_EACH = { [ids.mycam]: 1, [ids.mytimeseries]: 1, [ids.mysensor]: 1, [ids.mycam2]: 1 };

let container: HTMLElement;
let hydrated: Record<string, unknown> | undefined;

beforeEach(async () => {
	container = document.createElement('div');
	document.body.append(container);
	container.innerHTML = await commands.renderOnServer(FIXTURE_PATH);
});

afterEach(() => {
	vi.restoreAllMocks();
	if (hydrated) unmount(hydrated);
	hydrated = undefined;
	container.remove();
});

function hydrateFixture() {
	const fixture = hydrate(MountCountPanes, { target: container });
	hydrated = fixture;
	flushSync();
	return fixture;
}

function queryCameraNote() {
	return page.getByRole('textbox', { name: 'Note for Camera', exact: true });
}

describe('Panes: server rendering and hydration', () => {
	it('shows each pane in its place before the page hydrates', async () => {
		await expect.element(queryCameraNote()).toBeInViewport();
	});

	it('hydrates without a warning or an error', () => {
		const warn = vi.spyOn(console, 'warn');
		const error = vi.spyOn(console, 'error');

		hydrateFixture();

		expect(warn).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();
	});

	it('shows each pane in its place once the page hydrates', async () => {
		hydrateFixture();

		await expect.element(queryCameraNote()).toBeInViewport();
		expect(page.getByRole('textbox').elements(), 'a pane renders twice').toHaveLength(4);
	});

	it('mounts each pane once when the page hydrates', () => {
		const fixture = hydrateFixture();

		expect(fixture.readMounts()).toEqual(ONCE_EACH);
	});

	it('keeps a hydrated pane mounted when it moves', () => {
		const fixture = hydrateFixture();

		fixture.apply((root) => movePane(root, ids.mycam, ids.mycam2, 'row', 'second', 'moved'));

		expect(fixture.readMounts()).toEqual(ONCE_EACH);
	});
});
