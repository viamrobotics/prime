<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	import Icon from '../Icon/Icon.svelte';
	import { moveSteps } from './move.ts';
	import { useTabsTrigger } from './useTabsTrigger.ts';

	interface Props extends Omit<
		HTMLButtonAttributes,
		'type' | 'disabled' | 'tabindex' | 'aria-label' | 'aria-labelledby' | 'onclick'
	> {
		step: 'previous' | 'next';
		id?: string;
	}

	const { step, class: extraClasses, children, ...restProps }: Props = $props();

	const uid = $props.id();
	const verbId = `${uid}-verb`;
	const directionId = `${uid}-direction`;

	const trigger = useTabsTrigger();

	const canMove = $derived(trigger !== undefined && moveSteps[step].canMove(trigger.move));

	function onclick(event: MouseEvent) {
		event.stopPropagation();
		if (trigger) moveSteps[step].apply(trigger.move);
	}
</script>

{#if trigger}
	<button
		type="button"
		{...restProps}
		class={['icon-button', extraClasses]}
		tabindex={-1}
		disabled={!canMove}
		aria-labelledby="{verbId} {trigger.labelId} {directionId}"
		{onclick}
	>
		<span id={verbId} hidden>Move</span>
		<span id={directionId} hidden>{moveSteps[step].direction}</span>
		{#if children}
			{@render children()}
		{:else}
			<Icon icon={moveSteps[step].icon} size="sm" />
		{/if}
	</button>
{/if}
