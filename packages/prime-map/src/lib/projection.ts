import { LngLat, MercatorCoordinate, type LngLatLike } from 'maplibre-gl';

/** A point on the Mercator plane in meters, from the plane's northwest corner. `y` grows south. */
export interface CartesianPoint {
	x: number;
	y: number;
}

/** The Web Mercator coordinate of a longitude and latitude, at sea level. */
export function lngLatToMercator(lngLat: LngLatLike): MercatorCoordinate {
	return MercatorCoordinate.fromLngLat(lngLat, 0);
}

/**
 * A Mercator coordinate in meters. `scale` is Mercator units per meter, which defaults to the
 * coordinate's own latitude.
 */
export function mercatorToCartesian(
	mercator: MercatorCoordinate,
	scale = mercator.meterInMercatorCoordinateUnits()
): CartesianPoint {
	return { x: mercator.x / scale, y: mercator.y / scale };
}

/** A longitude and latitude in meters, through Mercator. */
export function lngLatToCartesian(lngLat: LngLatLike, scale?: number): CartesianPoint {
	return mercatorToCartesian(lngLatToMercator(lngLat), scale);
}

/** The Mercator coordinate of a point in meters, at sea level. */
export function cartesianToMercator(x: number, y: number, scale: number): MercatorCoordinate {
	return new MercatorCoordinate(x * scale, y * scale, 0);
}

/** The longitude and latitude of a point in meters, through Mercator. */
export function cartesianToLngLat(x: number, y: number, scale: number): LngLat {
	return cartesianToMercator(x, y, scale).toLngLat();
}
