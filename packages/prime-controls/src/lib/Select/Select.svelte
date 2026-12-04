<!--
@component
prime-ui's `Select` at a tool panel's scale. Compose it from [`Select.Trigger`](./SelectTrigger.svelte)
holding a [`Select.Value`](./SelectValue.svelte), and a [`Select.Content`](./SelectContent.svelte) holding
a [`Select.Viewport`](./SelectViewport.svelte), the same parts and keyboard as prime-ui's.

```svelte
<Select bind:value items={modes}>
	<Select.Trigger>
		<Select.Value placeholder="Mode" />
	</Select.Trigger>
	<Select.Content>
		<Select.Viewport>
			<Select.Items />
		</Select.Viewport>
	</Select.Content>
</Select>
```

Without children it renders those parts itself from `items`, named by a visible `label`, `aria-label`,
or `aria-labelledby`. A `label` sits before the trigger in the row `NumberField` uses. The trigger fills
its container's width, and `class` lands on the trigger:

```svelte
<Select {items} bind:value label="Mode" />
```
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';

	// Aliased, because a `typeof Select` here would name this component in the published types.
	import { Select as PrimeSelect } from '@viamrobotics/prime-ui';

	import type { ChildlessSelectProps, ComposedSelectProps, SelectName } from './select-props.ts';

	import { provideSelectItems } from './useSelectItems.ts';
	import SelectDefaultTree from './SelectDefaultTree.svelte';

	// allowDeselect reaches the root through prime-ui's props and keeps its headless name, since no
	// native or standard name exists.
	type RootProps = Omit<ComponentProps<typeof PrimeSelect>, 'children'>;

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

<PrimeSelect bind:value {items} {disabled} {...restProps}>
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
</PrimeSelect>
