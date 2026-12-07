import type { Map } from 'maplibre-gl';

import { LngLat } from 'maplibre-gl';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';

import '../../../../test/tailwind.css';
import type { MapLibreContext } from '../useMapLibre.svelte.ts';
import EventProbe from './fixtures/EventProbe.svelte';
import MapWithEventProbe from './fixtures/MapWithEventProbe.svelte';
import BoundMap from './fixtures/BoundMap.svelte';
import MapWithProbe from './fixtures/MapWithProbe.svelte';
import OrphanProbe from './fixtures/OrphanProbe.svelte';
import { LOAD_TIMEOUT, waitForMap } from '../../../../test/map-load.ts';
import { blockMapNetwork } from '../../../../test/map-network.ts';

async function waitForContext(oncontext: Mock<(context: MapLibreContext) => void>) {
	await vi.waitFor(() => expect(oncontext).toHaveBeenCalled(), LOAD_TIMEOUT);
	const [context] = oncontext.mock.calls[0];
	return context;
}

async function renderBound() {
	const oncreate = vi.fn<(map: Map) => void>();
	const screen = render(BoundMap, { props: { oncreate } });
	const map = await waitForMap(oncreate);
	return { screen, map };
}

beforeEach(() => {
	blockMapNetwork();
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('useMapLibre', () => {
	it('throws outside a <MapLibre>', () => {
		expect(() => render(OrphanProbe)).toThrow(
			'useMapLibre is a context sensitive hook that must be used inside a <MapLibre> component.'
		);
	});

	it('gives children the map and the props once the map loads', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		render(MapWithProbe, {
			props: { zoom: 4, center: new LngLat(10, 20), satellite: true, oncontext }
		});

		const context = await waitForContext(oncontext);

		expect(context.map.getZoom()).toBe(4);
		expect(context.zoom).toBe(4);
		expect(context.center.lng).toBeCloseTo(10);
		expect(context.mapProvider).toBe('open-street');
		expect(context.maxZoom).toBe(21);
		expect(context.apiKey).toBeUndefined();
		await expect.element(page.getByTestId('satellite')).toHaveTextContent('true');
	});

	it('follows the camera when the map moves', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		render(MapWithProbe, { props: { zoom: 4, oncontext } });
		const context = await waitForContext(oncontext);

		context.map.jumpTo({ center: [30, 10], zoom: 6 });

		await expect.element(page.getByTestId('zoom')).toHaveTextContent('6');
		await expect.element(page.getByTestId('lng')).toHaveTextContent('30');
	});

	it('follows a changed zoom prop', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		const screen = render(MapWithProbe, { props: { zoom: 4, oncontext } });
		const context = await waitForContext(oncontext);

		await screen.rerender({ zoom: 7 });

		await expect.element(page.getByTestId('zoom')).toHaveTextContent('7');
		expect(context.map.getZoom()).toBe(7);
	});

	it('reports the canvas size after a resize', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		render(MapWithProbe, { props: { oncontext } });

		await waitForContext(oncontext);

		await expect.element(page.getByTestId('width')).toHaveTextContent('400');
	});

	it('shows the OpenStreetMap satellite layer for a satellite prop', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		render(MapWithProbe, { props: { satellite: true, oncontext } });
		const context = await waitForContext(oncontext);

		expect(context.map.getLayoutProperty('satellite', 'visibility')).toBe('visible');
	});

	it('lets a child write satellite', async () => {
		const oncontext = vi.fn<(context: MapLibreContext) => void>();
		render(MapWithProbe, { props: { oncontext } });
		const context = await waitForContext(oncontext);

		context.satellite = true;

		await expect.element(page.getByTestId('satellite')).toHaveTextContent('true');
	});
});

describe('MapLibre bindings', () => {
	it('writes the camera back through bind:center and bind:zoom', async () => {
		const { map } = await renderBound();

		map.jumpTo({ center: [30, 10], zoom: 6 });

		await expect.element(page.getByTestId('bound-lng')).toHaveTextContent('30');
		await expect.element(page.getByTestId('bound-zoom')).toHaveTextContent('6');
	});

	it('moves the camera when the bound zoom changes', async () => {
		const { map } = await renderBound();

		await page.getByRole('button', { name: 'Zoom to 8' }).click();

		await vi.waitFor(() => expect(map.getZoom()).toBe(8));
	});

	it('writes a satellite control back through bind:satellite', async () => {
		await renderBound();

		await page.getByRole('checkbox', { name: 'Satellite' }).click();

		await expect.element(page.getByTestId('bound-satellite')).toHaveTextContent('true');
	});

	it('shows satellite imagery when the bound satellite changes', async () => {
		const { map } = await renderBound();

		await page.getByRole('button', { name: 'Show satellite' }).click();

		await vi.waitFor(() =>
			expect(map.getLayoutProperty('satellite', 'visibility')).toBe('visible')
		);

		await expect.element(page.getByRole('checkbox', { name: 'Satellite' })).toBeChecked();
	});

	it('removes the map once it unmounts', async () => {
		const { screen, map } = await renderBound();
		const remove = vi.spyOn(map, 'remove');

		screen.unmount();

		await vi.waitFor(() => expect(remove).toHaveBeenCalledOnce());
	});
});

describe('useMapLibreEvent', () => {
	it('throws outside a <MapLibre>', () => {
		expect(() => render(EventProbe, { props: { onmove: vi.fn() } })).toThrow(
			/inside a <MapLibre> component/
		);
	});

	it('calls the listener on the event and stops once the caller unmounts', async () => {
		const onmove = vi.fn();
		const oncreate = vi.fn<(map: Map) => void>();
		const screen = render(MapWithEventProbe, { props: { listening: true, onmove, oncreate } });
		const map = await waitForMap(oncreate);

		map.jumpTo({ center: [5, 5] });
		expect(onmove).toHaveBeenCalled();

		await screen.rerender({ listening: false });
		onmove.mockClear();
		map.jumpTo({ center: [6, 6] });

		expect(onmove).not.toHaveBeenCalled();
	});
});
