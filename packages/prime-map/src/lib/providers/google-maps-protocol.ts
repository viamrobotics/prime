import { addProtocol, type GetResourceResponse, type RequestParameters } from 'maplibre-gl';

const sessions = new Map<string, Promise<string>>();

let registration: Promise<boolean> | undefined;

/**
 * Registers the `google://` tile protocol with maplibre-gl, once a test session with `apiKey`
 * succeeds. Resolves `false` when the key cannot open a session, and a later call tries again.
 * Calls during or after a success share it, without a new session.
 */
export function registerGoogleMapsProtocol(apiKey: string): Promise<boolean> {
	registration ??= testGoogleMapsApi(apiKey).then((passed) => {
		if (passed) {
			addProtocol('google', loadGoogleTile);
		} else {
			registration = undefined;
		}

		return passed;
	});

	return registration;
}

function hasSession(value: unknown): value is { session: string } {
	return (
		typeof value === 'object' &&
		value !== null &&
		'session' in value &&
		typeof value.session === 'string'
	);
}

async function fetchSession(mapType: string, key: string): Promise<string> {
	const response = await fetch(`https://tile.googleapis.com/v1/createSession?key=${key}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ mapType, language: 'en-US', region: 'US', overlay: true })
	});

	if (!response.ok) {
		throw new Error('Failed to create Google Maps session');
	}

	const result: unknown = await response.json();
	if (!hasSession(result)) {
		throw new Error('Google Maps session response has no session');
	}

	return result.session;
}

async function fetchTile(url: URL, session: string, key: string) {
	const tile = await fetch(
		`https://tile.googleapis.com/v1/2dtiles${url.pathname}?session=${session}&key=${key}`
	);

	if (!tile.ok) {
		throw new Error('Failed to get Google Maps tile');
	}

	return { data: await tile.arrayBuffer() };
}

// A failed session leaves the cache, so the next tile asks for a new one.
function requestSession(mapType: string, key: string, sessionKey: string): Promise<string> {
	const cached = sessions.get(sessionKey);
	if (cached) {
		return cached;
	}

	const session = fetchSession(mapType, key);
	sessions.set(sessionKey, session);
	session.catch(() => sessions.delete(sessionKey));
	return session;
}

async function loadGoogleTile(
	params: RequestParameters
): Promise<GetResourceResponse<ArrayBuffer>> {
	const url = new URL(params.url.replace('google://', 'https://'));
	const key = url.searchParams.get('key') ?? '';
	const session = await requestSession(url.hostname, key, `${url.hostname}?${url.searchParams}`);

	return fetchTile(url, session, key);
}

async function testGoogleMapsApi(apiKey: string): Promise<boolean> {
	try {
		await fetchSession('roadmap', apiKey);
		return true;
	} catch {
		return false;
	}
}
