<!--
@component
Wraps the control a [`Tooltip`](./Tooltip.svelte) describes. It renders a `<span>` around its
children, never a button, so the control inside keeps its own role and focus behavior.

Focusing the control inside opens the tooltip. While it is open, the control's `aria-describedby`
names the [`Tooltip.Content`](./TooltipContent.svelte). A child with nothing focusable in it,
such as an [`Icon`](../Icon/Icon.svelte), opens the tooltip on hover only. Give the icon an
`aria-label` and `tabindex="0"` to make it reachable by keyboard.

Built on [bits-ui `Tooltip`](https://bits-ui.com/docs/components/tooltip).

```svelte
<Tooltip.Trigger>
	<button type="button" aria-label="Copy">Copy</button>
</Tooltip.Trigger>
```
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { Tooltip } from 'bits-ui';

	import {
		BUTTON_ONLY_ATTRIBUTES,
		describeFocusable,
		type FocusHandlers
	} from './tooltip-trigger.ts';

	interface Props extends HTMLAttributes<HTMLSpanElement> {
		/** Element id. `null` is not accepted. */
		id?: string;
	}

	const { id, children, ...restProps }: Props = $props();
</script>

<Tooltip.Trigger {id} {...restProps}>
	{#snippet child({ props })}
		{@const { onfocus, onblur, onfocusin, onfocusout } = props as FocusHandlers}
		<!-- Focus does not bubble and bits-ui listens with onfocus/onblur, so forward the bubbling pair. -->
		<span
			{...props}
			{...BUTTON_ONLY_ATTRIBUTES}
			onfocusin={(event) => {
				onfocusin?.(event);
				onfocus?.(event);
			}}
			onfocusout={(event) => {
				onfocusout?.(event);
				onblur?.(event);
			}}
			{@attach describeFocusable(props['aria-describedby'])}
		>
			{@render children?.()}
		</span>
	{/snippet}
</Tooltip.Trigger>
