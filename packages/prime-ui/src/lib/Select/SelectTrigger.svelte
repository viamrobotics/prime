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
	import { controlName, useField } from '../Field/useField.svelte.ts';
	import Icon from '../Icon/Icon.svelte';

	interface Props extends HTMLButtonAttributes {
		/** Replaces the trailing chevron. */
		indicator?: Snippet;
		/** Contextual state. Defaults to the enclosing field's `state`. */
		state?: FieldState;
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

	const name = $derived(controlName(field, { ariaLabel, ariaLabelledBy }));

	$effect(() => {
		if (element) warnIfUnnamed(element, 'Select.Trigger');
	});

	// `aria-disabled` keeps the trigger focusable, so bits-ui does not hold it back as it does
	// `disabled`. bits-ui runs the caller's handlers first and skips its own once one calls
	// `preventDefault`, so blocking here stops opening and typeahead.
	const isAriaDisabled = $derived(
		restProps['aria-disabled'] === true || restProps['aria-disabled'] === 'true'
	);
	const OPENING_KEYS = new Set([
		'Enter',
		' ',
		'ArrowUp',
		'ArrowDown',
		'Home',
		'End',
		'PageUp',
		'PageDown'
	]);

	// The keys bits-ui opens or selects on, and a lone printable character, which is typeahead.
	// Escape, Tab, F-keys, and Ctrl, Meta, or Alt shortcuts pass through.
	const opensOrSelects = (event: KeyboardEvent) => {
		if (OPENING_KEYS.has(event.key)) return true;
		return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
	};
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
		if (isAriaDisabled && opensOrSelects(event)) event.preventDefault();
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
