<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { DistributiveOmit } from '../../../__tests__/fixtures/distributive-omit.ts';

	import { untrack } from 'svelte';

	import Checkbox from '../../Checkbox.svelte';

	type Props = DistributiveOmit<ComponentProps<typeof Checkbox>, 'checked' | 'indeterminate'> & {
		initialChecked?: boolean;
		initialIndeterminate?: boolean;
	};

	const { initialChecked = false, initialIndeterminate = false, ...rest }: Props = $props();

	let checked = $state(untrack(() => initialChecked));
	let indeterminate = $state(untrack(() => initialIndeterminate));
</script>

<Checkbox {...rest} bind:checked bind:indeterminate />
<span data-testid="owner">{JSON.stringify({ checked, indeterminate })}</span>
