<!--
@component
Renders the `items` of the enclosing [`Select`](./Select.svelte) as
[`Select.Item`](./SelectItem.svelte)s. Composing `Select.Item` by hand still works.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	import type { SelectOption } from './option.ts';

	import ListboxItems from './ListboxItems.svelte';
	import SelectItem from './SelectItem.svelte';
	import { useSelect } from './useSelect.ts';

	interface Props {
		/** Replaces each item's label and check. Receives `{ item, selected, highlighted }`. */
		children?: Snippet<[{ item: SelectOption; selected: boolean; highlighted: boolean }]>;
	}

	const { children }: Props = $props();

	const select = useSelect('Select.Items');
</script>

<ListboxItems options={select.items} Item={SelectItem} {children} />
