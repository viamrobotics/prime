<!--
@component
A compact checkbox for tool panels: a 14 px box with an optional visible `label` after it, at the
`control-label` scale of the other prime-controls fields. Built on prime-ui's `Checkbox`, so it
keeps the bits-ui behavior and `aria-checked` true, false, or mixed.

```svelte
<Checkbox label="Start feed automatically" bind:checked />
```
-->
<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { AccessibleName } from '../accessible-name.ts';

	import { mdiCheck, mdiMinus } from '@mdi/js';
	import { Checkbox as PrimeCheckbox, type FieldState, Icon } from '@viamrobotics/prime-ui';
	import type { ComponentProps } from 'svelte';

	import ControlLabel from '../Hint/ControlLabel.svelte';
	import { formatHintId, joinDescribedBy } from '../Hint/described-by.ts';
	import { buildDisabledLabelClasses } from '../Hint/disabled-label-classes.ts';

	interface Props extends Omit<
		ComponentProps<typeof PrimeCheckbox>,
		'children' | 'class' | 'state'
	> {
		/**
		 * Visible label, rendered after the box. Without it, pass `aria-label` or
		 * `aria-labelledby`.
		 */
		label?: string;

		/**
		 * Help text, shown in a tooltip from an info button beside the label, and the box's
		 * accessible description. Needs a visible `label`.
		 */
		hint?: string;

		/**
		 * Contextual state. `warn` draws the `warning-dark` border. `error` draws the `danger-dark`
		 * border and sets `aria-invalid`. `info` changes no border.
		 */
		state?: FieldState;

		/** Classes for the root element, which holds the box and the label. */
		class?: ClassValue;

		/** Checked state. @default false */
		checked?: boolean;

		/** Indeterminate ("mixed") state. Wins over `checked`, and a press clears it. @default false */
		indeterminate?: boolean;
	}

	let {
		checked = $bindable(),
		indeterminate = $bindable(),
		label,
		hint,
		state,
		id: providedId,
		class: extraClasses,
		disabled,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: Props & AccessibleName = $props();

	const generatedId = $props.id();
	const id = $derived(providedId ?? generatedId);
	// `aria-disabled` keeps the box focusable but held back, so the label dims with it.
	const isHeldBack = $derived(
		Boolean(disabled) ||
			restProps['aria-disabled'] === true ||
			restProps['aria-disabled'] === 'true'
	);

	const hintId = $derived(formatHintId(id));
	const describedBy = $derived(joinDescribedBy([ariaDescribedby, label && hint && hintId]));
</script>

<div class={['group/row flex items-center gap-2', extraClasses]}>
	<PrimeCheckbox
		{...restProps}
		bind:checked
		bind:indeterminate
		{id}
		class="group/box flex shrink-0"
		{disabled}
		{state}
		aria-describedby={describedBy}
	>
		{#snippet children({ checked: isChecked, indeterminate: isIndeterminate })}
			{@const isFilled = isChecked || isIndeterminate}
			<!-- The box reads the button's own disabled and aria-invalid, so a disabled fieldset dims it too. -->
			<span
				class={[
					'flex size-3.5 items-center justify-center rounded-sm border text-white',
					isFilled
						? 'border-gray-9 bg-gray-9 group-disabled/box:bg-disabled-dark group-aria-disabled/box:bg-disabled-dark'
						: 'border-gray-7 bg-white group-hover/row:border-gray-9 group-disabled/box:bg-disabled-light group-aria-disabled/box:bg-disabled-light',
					state === 'warn' && 'border-warning-dark',
					'group-disabled/box:border-disabled-dark group-aria-disabled/box:border-disabled-dark group-aria-invalid/box:border-danger-dark'
				]}
			>
				{#if isIndeterminate}
					<Icon icon={mdiMinus} size="xs" />
				{:else if isChecked}
					<Icon icon={mdiCheck} size="xs" />
				{/if}
			</span>
		{/snippet}
	</PrimeCheckbox>
	<ControlLabel
		{label}
		class={[
			isHeldBack ? 'cursor-not-allowed' : 'cursor-pointer',
			buildDisabledLabelClasses(isHeldBack)
		]}
		for={id}
		{hint}
		disabled={Boolean(disabled)}
	/>
</div>
