<script lang="ts">
	import { useTabs } from './useTabs.svelte.ts';
	import { DEFAULT_TABS_VARIANT, LANDING_SLOT_CLASSES } from './variant.ts';

	interface Props {
		label: string;
	}

	const { label }: Props = $props();

	const tabs = useTabs();
</script>

<span
	class={LANDING_SLOT_CLASSES[tabs?.variant ?? DEFAULT_TABS_VARIANT]}
	inert
	aria-hidden="true"
	data-tab-landing
>
	<span class="rounded-sm bg-info-light px-2 py-0.5 text-xs whitespace-nowrap text-info-dark">
		{label}
	</span>
</span>
