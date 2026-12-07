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

export function useSelect(part: string): SelectContext {
	const context = getContext<SelectContext | undefined>(SELECT_KEY);
	if (!context) throw new Error(`${part} must be rendered inside a Select.`);
	return context;
}
