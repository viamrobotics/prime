<!--
@component
A compact text field for tool panels: a native text input with an optional visible `label` before
it, in the same row layout as `NumberField`. The label focuses the input and does not scrub.
A `suffix` such as a unit or a file extension draws inside the input's right edge. A cleared field
is the empty string.

```svelte
<TextField label="Motion name" placeholder="builtin" bind:value />
```
-->
<script lang="ts">
	import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
	import type { AccessibleName } from '../accessible-name.ts';

	import { type FieldState, Input } from '@viamrobotics/prime-ui';

	import ControlLabel from '../Hint/ControlLabel.svelte';
	import { formatHintId, joinDescribedBy } from '../Hint/described-by.ts';

	interface Props extends Omit<HTMLInputAttributes, 'value' | 'type' | 'children' | 'class'> {
		/**
		 * Visible label, rendered before the input. Without it, pass `aria-label` or
		 * `aria-labelledby`.
		 */
		label?: string;

		/**
		 * Help text, shown in a tooltip from an info button beside the label, and the control's
		 * accessible description. Needs a visible `label`.
		 */
		hint?: string;

		/**
		 * Short text such as a unit, drawn after the value and part of the control's accessible
		 * description.
		 */
		suffix?: string;

		/**
		 * Contextual state. `warn` draws the `warning-dark` border. `error` draws the `danger-dark`
		 * border and sets `aria-invalid`. `info` changes no border.
		 */
		state?: FieldState;

		/** Classes for the root element, which holds the label and the input. */
		class?: ClassValue;

		/** Current text, `undefined` until set. A cleared field writes the empty string. */
		value?: string;
	}

	let {
		value = $bindable(),
		label,
		hint,
		suffix,
		state,
		id: providedId,
		class: extraClasses,
		disabled,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: Props & AccessibleName = $props();

	const generatedId = $props.id();
	const id = $derived(providedId ?? generatedId);
	const hintId = $derived(formatHintId(id));
	const suffixId = $derived(`${id}-suffix`);
	const describedBy = $derived(
		joinDescribedBy([ariaDescribedby, label && hint && hintId, suffix && suffixId])
	);
</script>

{#snippet input(classes: string)}
	<Input
		{...restProps}
		bind:value
		{id}
		class={classes}
		type="text"
		{disabled}
		{state}
		aria-describedby={describedBy}
	/>
{/snippet}

<div class={['field-row', extraClasses]}>
	<ControlLabel {label} for={id} {hint} disabled={Boolean(disabled)} />
	{#if suffix}
		<Input.Group class="min-w-0 flex-1 input-compact">
			{@render input('min-w-0 flex-1')}
			<span id={suffixId} class="shrink-0 text-subtle-2">{suffix}</span>
		</Input.Group>
	{:else}
		{@render input('min-w-0 flex-1 input-compact')}
	{/if}
</div>
