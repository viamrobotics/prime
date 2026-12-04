<!--
@component
A radio group. Compose options with [`RadioGroup.Item`](./RadioGroupItem.svelte).
Inside a [`Field`](../Field/Field.svelte) it takes its `id` (the field's
`controlId`), `disabled`, `required`, `state`, `aria-describedby`, and name from there.
 An `error` state sets
`aria-invalid` and colors the items' default icons. See [`Field`](../Field/Field.svelte) for pairing it
with a `Hint`.

Built on [bits-ui `RadioGroup`](https://bits-ui.com/docs/components/radio-group).

Focus never lands on the group `<div>`, and `focus` and `blur` do not bubble. To observe
focus, set `onfocusin` and `onfocusout` on `RadioGroup`, or `onfocus` and `onblur` on an
item.

```svelte
<Field label="Size" class="flex flex-col gap-1">
	<Label />
	<RadioGroup bind:value name="size">
		<RadioGroup.Item value="sm">Small</RadioGroup.Item>
		<RadioGroup.Item value="md">Medium</RadioGroup.Item>
	</RadioGroup>
</Field>
```
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { RadioGroup } from 'bits-ui';

	import { warnIfUnnamed } from '../accessible-name-warning.ts';
	import { fieldState, FieldStates, type FieldState } from '../Field/state.ts';
	import { resolveControlName, useField } from '../Field/useField.svelte.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange'> {
		/** Direction the items are laid out. @default 'vertical' */
		orientation?: 'vertical' | 'horizontal';

		/** Name for form submission. */
		name?: string;

		/** Disable all options. Defaults to the enclosing field's `disabled`. */
		disabled?: boolean;

		/** Make selection required. Defaults to the enclosing field's `required`. */
		required?: boolean;

		/** Contextual state. Defaults to the enclosing field's `state`. */
		state?: FieldState;

		/** The selected value. Two-way bindable. */
		value?: string;
	}

	let {
		id,
		value = $bindable(),
		orientation = 'vertical',
		name,
		disabled,
		required,
		state: stateProp,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledBy,
		'aria-describedby': describedBy,
		class: extraClasses,
		children,
		...restProps
	}: Props = $props();

	const field = useField();
	const uid = $props.id();
	let element = $state<HTMLDivElement | null>(null);

	const accessibleName = $derived(resolveControlName(field, { ariaLabel, ariaLabelledBy }));

	$effect(() => {
		if (element) warnIfUnnamed(element, 'RadioGroup');
	});

	const isDisabled = $derived(disabled ?? field?.disabled ?? false);
	const isRequired = $derived(required ?? field?.required ?? false);
	const currentState = $derived(stateProp ?? field?.state ?? FieldStates.None);
	const isError = $derived(fieldState.isError(currentState));
</script>

<RadioGroup.Root
	bind:ref={element}
	bind:value={() => value ?? '', (next) => (value = next)}
	id={id ?? field?.controlId ?? uid}
	aria-label={accessibleName['aria-label']}
	aria-labelledby={accessibleName['aria-labelledby']}
	class={['group flex', orientation === 'vertical' ? 'flex-col' : 'flex-row', extraClasses]}
	{orientation}
	{name}
	disabled={isDisabled}
	required={isRequired}
	loop
	aria-invalid={isError || undefined}
	aria-describedby={describedBy ?? field?.describedBy}
	{...restProps}
>
	{@render children?.()}
</RadioGroup.Root>
