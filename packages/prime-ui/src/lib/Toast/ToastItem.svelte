<script lang="ts">
	import { mdiClose } from '@mdi/js';
	import { normalizeProps, useMachine } from '@zag-js/svelte';
	import * as toast from '@zag-js/toast';

	import Icon from '../Icon/Icon.svelte';
	import { GLYPHS, ROLES } from './toast.ts';
	import { typeToToastVariant } from './useToast.ts';

	interface Props {
		item: toast.Props;
		/** The item's position in the stack, which sets how far down it sits. */
		index: number;
		parent: toast.GroupService;
	}

	const { item, index, parent }: Props = $props();

	const service = useMachine(toast.machine, () => ({ ...item, parent, index }));

	const api = $derived(toast.connect(service, normalizeProps));
	const variant = $derived(typeToToastVariant(api.type));
	const glyph = $derived(GLYPHS[variant]);
</script>

<!-- The width cap is against the viewport: a region pinned to one side has no width of its own for a percentage to resolve against. -->
<div
	{...api.getRootProps()}
	class="toast-stack-item flex h-10 w-80 max-w-[calc(100vw-var(--spacing)*8)] items-center gap-2 rounded-sm border border-medium bg-medium px-3 focus-ring"
	role={ROLES[variant]}
>
	<span {...api.getGhostBeforeProps()}></span>
	<span {...api.getGhostAfterProps()}></span>
	<Icon class={['shrink-0', glyph.tone]} icon={glyph.path} size="base" />
	<span class="min-w-0 truncate text-sm text-default" {...api.getTitleProps()}>{api.title}</span>
	{#if api.description}
		<span class="min-w-0 truncate text-sm text-subtle-1" {...api.getDescriptionProps()}>
			{api.description}
		</span>
	{/if}
	{#if item.action}
		<button
			{...api.getActionTriggerProps()}
			class="ml-auto shrink-0 text-sm font-medium text-link focus-ring"
		>
			{item.action.label}
		</button>
	{/if}
	<button
		{...api.getCloseTriggerProps()}
		aria-label="Dismiss"
		class={['icon-button shrink-0', !item.action && 'ml-auto']}
	>
		<Icon icon={mdiClose} size="sm" />
	</button>
</div>
