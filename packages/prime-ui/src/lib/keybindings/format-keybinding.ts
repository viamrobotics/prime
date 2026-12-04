import type { Keybinding } from './keybinding.ts';

const ARROW_SYMBOLS: Record<string, string> = {
	arrowup: '↑',
	arrowdown: '↓',
	arrowleft: '←',
	arrowright: '→'
};

/** A single key as it should be printed. `w` reads as `W`, `arrowup` as `↑`. */
export function formatKey(key: string): string {
	return ARROW_SYMBOLS[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

/**
 * The printed keys of a binding, one entry per key, for rendering a chip each. Apple keyboards
 * label the modifiers with symbols, so Mod reads `⌘` there and `Ctrl` elsewhere.
 *
 * `formatKeybinding` prints the same keys as one string. Use that where markup will not fit,
 * such as a `title` attribute.
 */
export function splitKeybinding(binding: Keybinding): string[] {
	const apple = isAppleDevice();

	return bindingToTokens(binding).map((token) => {
		if (token === 'Mod') return apple ? '⌘' : 'Ctrl';
		if (token === 'Shift') return apple ? '⇧' : 'Shift';
		return formatKey(token);
	});
}

/** A binding as one run of text: `⌘⇧Z` on Apple devices, `Ctrl+Shift+Z` elsewhere. */
export function formatKeybinding(binding: Keybinding): string {
	return splitKeybinding(binding).join(isAppleDevice() ? '' : '+');
}

function isAppleDevice() {
	return /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
}

function bindingToTokens(binding: Keybinding): string[] {
	const tokens: string[] = [];

	if (binding.mod) tokens.push('Mod');
	if (binding.shift) tokens.push('Shift');
	tokens.push(binding.key);

	return tokens;
}
