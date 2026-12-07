<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	import { normalizeProps, useMachine } from '@zag-js/svelte';
	import * as toast from '@zag-js/toast';

	import { Banner } from '../Banner/banner.ts';
	import { COUNTDOWN_STEP_MS } from './notify.ts';
	import { typeToNotifyVariant, type NotifyMeta } from './useNotify.ts';

	interface Props {
		item: toast.Props<string | Snippet>;
		/** The item's position in the stack, which sets how far down it sits. */
		index: number;
		parent: toast.GroupService;
	}

	const { item, index, parent }: Props = $props();

	const service = useMachine(toast.machine, () => ({ ...item, parent, index }));
	const api = $derived(toast.connect(service, normalizeProps));

	// zag types every id as nullable, and the Banner parts take a string or nothing.
	const rootProps = $derived(api.getRootProps());
	const titleProps = $derived(api.getTitleProps());
	const descriptionProps = $derived(api.getDescriptionProps());
	// zag's attribute bag, narrowed to what `Banner.Close` takes beside the name it sets here.
	const closeProps = $derived(
		api.getCloseTriggerProps() as Omit<
			HTMLButtonAttributes,
			'id' | 'aria-label' | 'aria-labelledby' | 'children'
		> & { id?: string | null }
	);

	const variant = $derived(typeToNotifyVariant(api.type));
	const description = $derived(item.description);
	const meta = $derived(item.meta as NotifyMeta | undefined);
	const progress = $derived(variant === 'pending' ? meta?.progress : undefined);
	const duration = $derived(
		item.duration !== undefined && Number.isFinite(item.duration) ? item.duration : undefined
	);

	let elapsed = $state(0);
	const countdown = $derived(
		duration === undefined ? undefined : { max: duration, value: Math.max(duration - elapsed, 0) }
	);

	$effect(() => {
		if (duration === undefined) return;
		elapsed = 0;
		const timer = setInterval(() => {
			if (!api.paused) elapsed += COUNTDOWN_STEP_MS;
		}, COUNTDOWN_STEP_MS);

		return () => clearInterval(timer);
	});
</script>

<!-- zag's root role is always status, so it is dropped for the one Banner picks by variant. -->
<Banner
	{...rootProps}
	id={rootProps.id ?? undefined}
	class="toast-stack-item w-96 focus-ring"
	{variant}
	role={undefined}
>
	<Banner.Title {...titleProps} id={titleProps.id ?? undefined}>{item.title}</Banner.Title>
	{#if description !== undefined}
		<Banner.Description {...descriptionProps} id={descriptionProps.id ?? undefined}>
			{#if typeof description === 'string'}
				{description}
			{:else}
				{@render description()}
			{/if}
		</Banner.Description>
	{/if}
	{#if meta?.actions}
		<Banner.Actions>{@render meta.actions()}</Banner.Actions>
	{/if}
	<Banner.Close {...closeProps} id={closeProps.id ?? undefined} aria-label="Dismiss" />
	{#if progress !== undefined}
		<Banner.Progress label="Progress" value={progress} />
	{:else if countdown}
		<Banner.Progress label="Time until dismissed" max={countdown.max} value={countdown.value} />
	{/if}
</Banner>
