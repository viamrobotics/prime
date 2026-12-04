<!--
@component
The floating panel of a [`Select`](./Select.svelte), portaled to the body. Render a
[`Select.Viewport`](./SelectViewport.svelte) inside it.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { Select } from 'bits-ui';

	import { buildPortalProps, type PortalTarget } from '../portal.ts';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		/** Element id. `null` is not accepted. */
		id?: string;

		/** Text direction of the panel. `auto` is not accepted, because positioning needs a concrete direction. */
		dir?: 'ltr' | 'rtl';

		/** Which side of the trigger the panel opens on. @default 'bottom' */
		side?: 'top' | 'right' | 'bottom' | 'left';

		/** Alignment of the panel along the trigger's edge. @default 'start' */
		align?: 'start' | 'center' | 'end';

		/** Gap in pixels between the trigger and the panel. @default 4 */
		sideOffset?: number;

		/** Shift in pixels along the alignment axis. @default 0 */
		alignOffset?: number;

		/** Where the panel renders: `true` at the end of `<body>`, `false` in place, or inside an element or the first match of a CSS selector. @default true */
		portal?: PortalTarget;
	}

	// `side`, `align`, `sideOffset`, and `alignOffset` are bits-ui's anchor-placement names, shared with Floating UI. No native name exists to prefer.
	const {
		class: extraClasses,
		children,
		portal,
		side = 'bottom',
		align = 'start',
		sideOffset = 4,
		alignOffset = 0,
		...restProps
	}: Props = $props();
</script>

<Select.Portal {...buildPortalProps(portal)}>
	<Select.Content
		class={[
			'z-popover max-h-(--bits-select-content-available-height) w-(--bits-select-anchor-width) min-w-(--bits-select-anchor-width) overflow-hidden popover-panel',
			extraClasses
		]}
		{side}
		{align}
		{sideOffset}
		{alignOffset}
		{...restProps}
	>
		{@render children?.()}
	</Select.Content>
</Select.Portal>
