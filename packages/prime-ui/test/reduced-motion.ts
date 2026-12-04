import { cdp } from 'vitest/browser';

export function emulateReducedMotion(value: 'reduce' | 'no-preference') {
	return cdp().send('Emulation.setEmulatedMedia', {
		features: [{ name: 'prefers-reduced-motion', value }]
	});
}
