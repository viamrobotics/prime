import type { Map } from 'maplibre-gl';

import { expect, vi, type Mock } from 'vitest';

export const LOAD_TIMEOUT = { timeout: 10_000 };

/** Waits for a fixture's `onCreate` and returns the map it was called with. */
export async function waitForMap(onCreate: Mock<(map: Map) => void>): Promise<Map> {
	await vi.waitFor(() => expect(onCreate).toHaveBeenCalled(), LOAD_TIMEOUT);
	const [map] = onCreate.mock.calls[0];
	return map;
}
