import { createRawSnippet } from 'svelte';

export function createTextSnippet(value: string) {
	return createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));
}
