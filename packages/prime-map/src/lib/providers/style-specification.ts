import type { StyleSpecification } from 'maplibre-gl';

import { DEFAULT_MAX_ZOOM } from './default-max-zoom.ts';
import { registerGoogleMapsProtocol } from './google-maps-protocol.ts';
import { buildGoogleMapsStyle } from './google-maps-style.ts';
import { MapProviders, type MapProvider } from './map-provider.ts';
import { buildOpenStreetMapStyle } from './open-street-map-style.ts';

/**
 * The style for a provider, showing satellite imagery when `satelliteMode` is set. Google Maps
 * without a working `apiKey` falls back to OpenStreetMap with a console warning.
 */
export async function resolveStyleSpecification(
	provider: MapProvider,
	apiKey?: string,
	maxZoom = DEFAULT_MAX_ZOOM,
	satelliteMode = false
): Promise<StyleSpecification> {
	switch (provider) {
		case MapProviders.googleMaps: {
			return resolveGoogleMapsStyle(apiKey, maxZoom, satelliteMode);
		}
		case MapProviders.openStreet: {
			return buildOpenStreetMapStyle(maxZoom, satelliteMode);
		}
	}
}

async function resolveGoogleMapsStyle(
	apiKey: string | undefined,
	maxZoom: number,
	satelliteMode: boolean
): Promise<StyleSpecification> {
	if (!apiKey) {
		console.warn('Google Maps API key is required, falling back to OpenStreetMap');
		return buildOpenStreetMapStyle(maxZoom, satelliteMode);
	}

	try {
		const success = await registerGoogleMapsProtocol(apiKey);
		if (!success) {
			console.warn('Google Maps protocol registration failed, falling back to OpenStreetMap');
			return buildOpenStreetMapStyle(maxZoom, satelliteMode);
		}

		return buildGoogleMapsStyle(apiKey, maxZoom, satelliteMode ? 'satellite' : 'roadmap');
	} catch (error) {
		console.error('Failed to create Google Maps style, falling back to OpenStreetMap:', error);
		return buildOpenStreetMapStyle(maxZoom, satelliteMode);
	}
}
