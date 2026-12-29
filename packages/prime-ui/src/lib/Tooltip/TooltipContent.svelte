<!--
@component
The label of a [`Tooltip`](./Tooltip.svelte). It renders in a portal, positioned beside the
trigger or its `anchor`, and flips to the opposite side when there is no room.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { Tooltip } from 'bits-ui';

	import { buildPortalProps, type PortalTarget } from '../portal.ts';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		/** Element id. `null` is not accepted. */
		id?: string;

		/** Text direction of the label. `auto` is not accepted, because positioning needs a concrete direction. */
		dir?: 'ltr' | 'rtl';

		/**
		 * The element the label is placed against, such as the input inside a trigger that also wraps
		 * its label. Hover and focus still follow the trigger. @default the trigger
		 */
		anchor?: HTMLElement | null;

		/** Which side of the anchor the label appears on. @default 'top' */
		side?: 'top' | 'right' | 'bottom' | 'left';

		/** Gap in pixels between the anchor and the label. @default 4 */
		sideOffset?: number;

		/** Where the label renders: `true` at the end of `<body>`, `false` in place, or inside an element or the first match of a CSS selector. @default true */
		portal?: PortalTarget;
	}

	const uid = $props.id();

	// `side` and `sideOffset` are bits-ui's anchor-placement names, shared with Floating UI. No native name exists to prefer.
	const {
		id = `tooltip-${uid}`,
		class: extraClasses,
		children,
		portal,
		anchor = null,
		side = 'top',
		sideOffset = 4,
		...restProps
	}: Props = $props();
</script>

<Tooltip.Portal {...buildPortalProps(portal)}>
	<Tooltip.Content
		{id}
		class={['z-tooltip max-w-xs bg-gray-9 px-2 py-1 text-xs text-white', extraClasses]}
		{side}
		{sideOffset}
		customAnchor={anchor}
		role="tooltip"
		{...restProps}
	>
		{@render children?.()}
	</Tooltip.Content>
</Tooltip.Portal>
