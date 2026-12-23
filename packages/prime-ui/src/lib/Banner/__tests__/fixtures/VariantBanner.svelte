<script lang="ts">
	import type { ComponentProps } from 'svelte';

	import { Banner } from '../../banner.ts';

	interface Props extends Pick<ComponentProps<typeof Banner>, 'variant' | 'placement' | 'role'> {
		description?: string;
	}

	const { variant, placement, role, description = 'Heads up' }: Props = $props();
</script>

<Banner {variant} {placement} {role}>
	<Banner.Description>{description}</Banner.Description>
</Banner>
