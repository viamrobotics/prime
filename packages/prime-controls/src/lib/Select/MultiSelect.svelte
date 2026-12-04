<!--
@component
prime-ui's `MultiSelect` at a tool panel's scale, holding several values. It takes the same parts as
[`Select`](../Select/Select.svelte), `MultiSelect.Trigger`, `MultiSelect.Content`, `MultiSelect.Viewport`,
and `MultiSelect.Items`, and the same keyboard. Picking an item toggles it and keeps the list open.
`bind:value` holds the selected values in the order they were picked.

```svelte
<MultiSelect bind:value items={layers}>
	<MultiSelect.Trigger aria-label="Layers">
		<MultiSelect.Value placeholder="Pick layers" />
	</MultiSelect.Trigger>
	<MultiSelect.Content>
		<MultiSelect.Viewport>
			<MultiSelect.Items />
		</MultiSelect.Viewport>
	</MultiSelect.Content>
</MultiSelect>
```

Without children it renders those parts itself from `items`, named by a visible `label`, `aria-label`,
or `aria-labelledby`. A `label` sits before the trigger in the row `NumberField` uses. The trigger fills
its container's width, and `class` lands on the trigger:

```svelte
<MultiSelect {items} bind:value label="Layers" />
```
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';

	// Aliased, because a `typeof MultiSelect` here would name this component in the published types.
	import { MultiSelect as PrimeMultiSelect } from '@viamrobotics/prime-ui';

	import type { ChildlessSelectProps, ComposedSelectProps, SelectName } from './select-props.ts';

	import { provideSelectItems } from './useSelectItems.ts';
	import SelectDefaultTree from './SelectDefaultTree.svelte';

	type RootProps = Omit<ComponentProps<typeof PrimeMultiSelect>, 'children'>;

	interface ComposedProps extends RootProps, ComposedSelectProps {}

	interface ChildlessProps extends RootProps, ChildlessSelectProps {}

	type Props = ComposedProps | (ChildlessProps & SelectName);

	let {
		value = $bindable(),
		items,
		children,
		placeholder,
		label,
		hint,
		disabled,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		'aria-disabled': ariaDisabled,
		'aria-describedby': ariaDescribedby,
		class: triggerClasses,
		...restProps
	}: Props = $props();

	provideSelectItems(() => items);
</script>

<PrimeMultiSelect bind:value {items} {disabled} {...restProps}>
	{#if children}
		{@render children()}
	{:else}
		<SelectDefaultTree
			{placeholder}
			{label}
			{hint}
			{ariaLabel}
			{ariaLabelledby}
			{disabled}
			{ariaDisabled}
			{ariaDescribedby}
			class={triggerClasses}
		/>
	{/if}
</PrimeMultiSelect>
