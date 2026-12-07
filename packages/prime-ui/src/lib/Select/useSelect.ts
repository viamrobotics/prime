import { getContext, setContext } from 'svelte';

import type { SelectOption } from './option.ts';

const SELECT_KEY = Symbol('Select');

interface SelectOptions {
	items: () => readonly SelectOption[] | undefined;
}

interface SelectContext {
	readonly items: readonly SelectOption[];
}

export function provideSelect(options: SelectOptions): SelectContext {
	return setContext<SelectContext>(SELECT_KEY, {
		get items() {
			return options.items() ?? [];
		}
	});
}

/** Reads the enclosing `Select` or `MultiSelect`. @throws When rendered outside one. `part` names the caller in the message. */
export function useSelect(part: string): SelectContext {
	const context = getContext<SelectContext | undefined>(SELECT_KEY);
	if (!context) throw new Error(`${part} must be rendered inside a Select.`);
	return context;
}
