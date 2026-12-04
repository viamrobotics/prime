/**
 * Lets transitions run on the shared page, which `tailwind.css` otherwise turns off so specs never
 * wait on one. Call `blockTransitions` in `afterEach` to restore the default.
 */
export function allowTransitions() {
	document.documentElement.toggleAttribute('data-allow-transitions', true);
}

/** Turns transitions back off on the shared page. */
export function blockTransitions() {
	document.documentElement.removeAttribute('data-allow-transitions');
}
