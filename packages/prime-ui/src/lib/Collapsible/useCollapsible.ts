import { getContext, setContext } from 'svelte';

const COLLAPSIBLE_KEY = Symbol('Collapsible');

interface CollapsibleOptions {
	open: () => boolean;
}

interface CollapsibleContext {
	readonly open: boolean;
}

export function provideCollapsible(options: CollapsibleOptions): CollapsibleContext {
	return setContext<CollapsibleContext>(COLLAPSIBLE_KEY, {
		get open() {
			return options.open();
		}
	});
}

// Undefined when a part is rendered outside a Collapsible.
export function useCollapsible(): CollapsibleContext | undefined {
	return getContext<CollapsibleContext | undefined>(COLLAPSIBLE_KEY);
}
