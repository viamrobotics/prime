<!--
@component
The button that opens a [`Select`](./Select.svelte). Inside a
[`Field`](../Field/Field.svelte) it takes its `id` (the field's `controlId`), `state`, `aria-describedby`, and name from there.
An `error` state sets `aria-invalid` and the error border, and `warn` the warning border, the same `input` class from `@viamrobotics/tailwind-config` an [`Input`](../Input/Input.svelte) wears. Pair it with a `Hint` or a
`Field.StateIcon` that says what is wrong, since the border color alone is not a signal
everyone can see.

Add a [`Select.Value`](./SelectValue.svelte) child to show the current selection.

A trailing chevron is rendered by default. Pass an `indicator` snippet to replace it:

```svelte
<script>
	import { mdiChevronDown } from '@mdi/js';
</script>

<Select.Trigger>
	<Select.Value placeholder="Pick one" />
	{#snippet indicator()}
		<Icon icon={mdiChevronDown} size="lg" />
	{/snippet}
</Select.Trigger>
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	import { mdiChevronDown } from '@mdi/js';
	import { Select } from 'bits-ui';

	import { warnIfUnnamed } from '../accessible-name-warning.ts';
	import { FieldStates, type FieldState } from '../Field/state.ts';
	import { resolveControlName, useField } from '../Field/useField.svelte.ts';
	import Icon from '../Icon/Icon.svelte';
	import { isOpeningKeypress } from './select-trigger.ts';

	interface Props extends HTMLButtonAttributes {
		/** Contextual state. Defaults to the enclosing field's `state`. */
		state?: FieldState;
		/** Replaces the trailing chevron. */
		indicator?: Snippet;
	}

	const {
		id,
		'aria-describedby': describedBy,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledBy,
		state: stateProp,
		class: extraClasses,
		indicator,
		children,
		onpointerdown,
		onpointerup,
		onclick,
		onkeydown,
		...restProps
	}: Props = $props();

	const field = useField();
	let element = $state<HTMLButtonElement | null>(null);

	const name = $derived(resolveControlName(field, { ariaLabel, ariaLabelledBy }));

	$effect(() => {
		if (element) warnIfUnnamed(element, 'Select.Trigger');
	});

	// `aria-disabled` keeps the trigger focusable, so bits-ui does not hold it back as it does
	// `disabled`. bits-ui runs the caller's handlers first and skips its own once one calls
	// `preventDefault`, so blocking here stops opening and typeahead.
	const isAriaDisabled = $derived(
		restProps['aria-disabled'] === true || restProps['aria-disabled'] === 'true'
	);

	const currentState = $derived(stateProp ?? field?.state ?? FieldStates.None);
</script>

<Select.Trigger
	bind:ref={element}
	id={id ?? field?.controlId}
	aria-describedby={describedBy ?? field?.describedBy}
	aria-label={name['aria-label']}
	aria-labelledby={name['aria-labelledby']}
	aria-invalid={currentState === FieldStates.Error || undefined}
	data-field-state={currentState === FieldStates.None ? undefined : currentState}
	class={[
		'flex input items-center justify-between gap-2 data-[state=open]:border-gray-9',
		extraClasses
	]}
	onpointerdown={(event) => {
		if (isAriaDisabled) {
			// preventDefault drops the compatibility mousedown that would focus the trigger.
			event.preventDefault();
			element?.focus();
		} else onpointerdown?.(event);
	}}
	onpointerup={(event) => {
		if (isAriaDisabled) event.preventDefault();
		else onpointerup?.(event);
	}}
	onclick={(event) => {
		if (isAriaDisabled) event.preventDefault();
		else onclick?.(event);
	}}
	onkeydown={(event) => {
		if (isAriaDisabled && isOpeningKeypress(event)) event.preventDefault();
		else onkeydown?.(event);
	}}
	{...restProps}
>
	{@render children?.()}
	{#if indicator}
		{@render indicator()}
	{:else}
		<Icon icon={mdiChevronDown} size="sm" class="shrink-0 text-subtle-2" />
	{/if}
</Select.Trigger>
