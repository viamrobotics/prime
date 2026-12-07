import type { LngLat } from 'maplibre-gl';

import { describe, expect, it, vi, type Mock } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import '../../../../test/tailwind.css';
import LngLatInput from '../LngLatInput.svelte';

function queryField(name: 'Lat' | 'Lng') {
	return page.getByRole('spinbutton', { name });
}

function findLastPair(oninput: Mock<(lngLat: LngLat) => void>) {
	const [lngLat] = oninput.mock.lastCall ?? [];
	return lngLat;
}

describe('LngLatInput', () => {
	it('names the pair "Latitude, longitude" by default', async () => {
		render(LngLatInput, { props: { oninput: vi.fn() } });

		await expect
			.element(page.getByRole('group', { name: 'Latitude, longitude' }))
			.toBeInTheDocument();
	});

	it('names the pair from label', async () => {
		render(LngLatInput, { props: { label: 'Obstacle', oninput: vi.fn() } });

		await expect.element(page.getByRole('group', { name: 'Obstacle' })).toBeInTheDocument();
	});

	it('shows lat and lng in their fields', async () => {
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput: vi.fn() } });

		await expect.element(queryField('Lat')).toHaveValue(20);
		await expect.element(queryField('Lng')).toHaveValue(10);
	});

	it('calls oninput with the typed latitude and the current longitude', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lat'), '45');

		expect(findLastPair(oninput)?.lat).toBe(45);
		expect(findLastPair(oninput)?.lng).toBe(10);
	});

	it('calls oninput with the typed longitude and the current latitude', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lng'), '-70');

		expect(findLastPair(oninput)?.lng).toBe(-70);
		expect(findLastPair(oninput)?.lat).toBe(20);
	});

	it('fills a missing coordinate with 0', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { oninput } });

		await userEvent.fill(queryField('Lat'), '5');

		expect(findLastPair(oninput)?.lng).toBe(0);
	});

	it('does not call oninput for an empty field', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lat'), '');

		expect(oninput).not.toHaveBeenCalled();
	});

	it('does not call oninput for a latitude past 90 or below -90', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lat'), '91');
		await userEvent.fill(queryField('Lat'), '-91');

		expect(oninput).not.toHaveBeenCalled();
	});

	it('calls oninput for a latitude at 90 and at -90', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lat'), '90');
		expect(findLastPair(oninput)?.lat).toBe(90);

		await userEvent.fill(queryField('Lat'), '-90');
		expect(findLastPair(oninput)?.lat).toBe(-90);
	});

	it('clamps the latitude keys to 90', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 90, oninput } });

		await userEvent.click(queryField('Lat'));
		await userEvent.keyboard('{ArrowUp}');

		expect(oninput.mock.calls.every(([lngLat]) => lngLat.lat <= 90)).toBe(true);
		await expect.element(queryField('Lat')).toHaveValue(90);
	});

	it('accepts a longitude past 180', async () => {
		const oninput = vi.fn<(lngLat: LngLat) => void>();
		render(LngLatInput, { props: { lng: 10, lat: 20, oninput } });

		await userEvent.fill(queryField('Lng'), '200');

		expect(oninput).toHaveBeenCalled();
	});

	it('marks both fields readonly when readonly is set', async () => {
		render(LngLatInput, { props: { lng: 10, lat: 20, readonly: true, oninput: vi.fn() } });

		await expect.element(queryField('Lat')).toHaveAttribute('readonly');
		await expect.element(queryField('Lng')).toHaveAttribute('readonly');
	});
});
