import type { SelectOption } from '@viamrobotics/prime-ui';

import { getContext, setContext } from 'svelte';

const ITEMS_KEY = Symbol('select-items');

type ItemsGetter = () => SelectOption[] | undefined;

export function provideSelectItems(items: ItemsGetter) {
	return setContext(ITEMS_KEY, items);
}

export function useSelectItems(): ItemsGetter | undefined {
	return getContext(ITEMS_KEY);
}
