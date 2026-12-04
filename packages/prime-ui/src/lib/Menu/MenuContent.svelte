<!--
@component
The floating panel of a [`Menu`](./Menu.svelte), portaled to the body. It holds [`Menu.Item`](./MenuItem.svelte) parts and the other menu parts.
It closes on Escape and on a press outside, and returns focus to the trigger.
The trigger names the panel unless you pass `aria-label` or `aria-labelledby`.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { DropdownMenu } from 'bits-ui';

	import { buildPortalProps, type PortalTarget } from '../portal.ts';
	import { useTriggerName } from './useTriggerName.svelte.ts';

	// side, align, sideOffset, and alignOffset are the anchor-placement vocabulary bits-ui shares with Floating UI. No native name exists, so they keep bits-ui's names.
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

	const uid = $props.id();

	const {
		id,
		class: extraClasses,
		children,
		portal,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledBy,
		side = 'bottom',
		align = 'start',
		sideOffset = 4,
		alignOffset = 0,
		...restProps
	}: Props = $props();

	const contentId = $derived(id ?? `menu-${uid}`);

	const triggerName = useTriggerName();
	const labelledBy = $derived(ariaLabelledBy ?? (ariaLabel ? undefined : triggerName?.id));

	let pressedTrigger: HTMLElement | null = null;

	// The trigger names the panel in aria-controls only while the menu is open, so it is looked up at the press.
	function captureTrigger() {
		pressedTrigger = document.querySelector(`[aria-controls="${CSS.escape(contentId)}"]`);
	}

	// bits-ui skips refocusing the trigger after any outside press, even one the modal layer swallows, so focus would stay on the body.
	function restoreFocus(event: Event) {
		const trigger = pressedTrigger;
		pressedTrigger = null;
		if (event.defaultPrevented || !trigger || document.activeElement !== document.body) return;
		event.preventDefault();
		trigger.focus();
	}
</script>

<DropdownMenu.Portal {...buildPortalProps(portal)}>
	<DropdownMenu.Content
		id={contentId}
		aria-label={ariaLabel}
		aria-labelledby={labelledBy}
		{side}
		{align}
		{sideOffset}
		{alignOffset}
		onInteractOutside={captureTrigger}
		onCloseAutoFocus={restoreFocus}
		class={['z-menu min-w-40 popover-panel p-1', extraClasses]}
		{...restProps}
	>
		{@render children?.()}
	</DropdownMenu.Content>
</DropdownMenu.Portal>
