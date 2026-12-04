import { cdp } from 'vitest/browser';

export function setReducedMotion(value: 'reduce' | 'no-preference'): Promise<unknown> {
	return cdp().send('Emulation.setEmulatedMedia', {
		features: [{ name: 'prefers-reduced-motion', value }]
	});
}
