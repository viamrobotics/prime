<!--
@component
A collapsible group of controls inside a [`Panel`](../Panel/Panel.svelte), built on prime-ui's
`Collapsible`. The `title` is the disclosure button's text, after a chevron that points right
while the folder is closed and down while it is open. Open by default. A `summary` adds a
short text at the end of the title row, such as what the folder holds while it is closed.

```svelte
<Folder title="Lighting" bind:open>
	<Slider label="Intensity" min={0} max={1} step={0.01} bind:value={intensity} />
</Folder>
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAttributes } from 'svelte/elements';

	import { mdiChevronRight } from '@mdi/js';
	import { Collapsible, Icon } from '@viamrobotics/prime-ui';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'id'> {
		/** Element id of the root. */
		id?: string;

		/** Visible title, the text of the button that opens and closes the folder. */
		title: string;

		/**
		 * Short text at the end of the title row, such as what the folder holds while it is closed.
		 * It is part of the button's accessible name.
		 */
		summary?: string;

		/** Whether the controls are shown. Two-way bindable. Open while it is `undefined`. */
		open?: boolean;

		/** Replaces the default chevron before the title. Receives `{ open }`. */
		indicator?: Snippet<[{ open: boolean }]>;

		/** Disable the button that opens and closes the folder. @default false */
		disabled?: boolean;

		/** Classes for the root element. */
		class?: ClassValue;

		/** The folder's controls. */
		children?: Snippet;
	}

	let {
		title,
		summary,
		open = $bindable(),
		disabled = false,
		indicator,
		class: extraClasses,
		children,
		...restProps
	}: Props = $props();

	const isOpen = $derived(open ?? true);
</script>

<!-- Any indicator turns off the trigger's own chevron at the far end of the row, which this
replaces with one before the title. -->
{#snippet trailing()}
	{#if summary}
		<span class="shrink-0 font-normal text-subtle-2">{summary}</span>
	{/if}
{/snippet}

<Collapsible
	{...restProps}
	bind:open={() => open ?? true, (next) => (open = next)}
	{disabled}
	class={extraClasses}
>
	<Collapsible.Trigger
		class="min-h-6 rounded-sm px-1 text-xs font-semibold enabled:hover:bg-ghost-light enabled:active:bg-ghost-medium"
		indicator={trailing}
	>
		<span class="flex min-w-0 items-center gap-1">
			{#if indicator}
				{@render indicator({ open: isOpen })}
			{:else}
				<Icon
					icon={mdiChevronRight}
					size="sm"
					class={[
						'shrink-0 text-subtle-2 transition-transform group-disabled:text-disabled-dark motion-reduce:transition-none',
						isOpen && 'rotate-90'
					]}
				/>
			{/if}
			<span class="min-w-0 truncate">{title}</span>
		</span>
	</Collapsible.Trigger>
	<!-- The left rule drops from the middle of the 16 px chevron, 4 px in from the row's edge. -->
	<Collapsible.Content class="field-grid mt-1 ml-3 gap-y-1 border-l border-light pl-2">
		{@render children?.()}
	</Collapsible.Content>
</Collapsible>
