<!--
@component
The trigger and list a childless [`Select`](./Select.svelte) or `MultiSelect` renders from its
`items`. With a visible `label` the trigger sits beside it in the row the other value controls use.
Render it inside a root that has called `provideSelectItems`.
-->
<script lang="ts">
	import type { ChildlessSelectProps } from './select-props.ts';

	import ControlLabel from '../Hint/ControlLabel.svelte';
	import { hintIdFor, joinDescribedBy } from '../Hint/described-by.ts';
	import Hint from '../Hint/Hint.svelte';
	import SelectContent from './SelectContent.svelte';
	import SelectItems from './SelectItems.svelte';
	import SelectTrigger from './SelectTrigger.svelte';
	import SelectValue from './SelectValue.svelte';
	import SelectViewport from './SelectViewport.svelte';

	interface Props extends Omit<
		ChildlessSelectProps,
		'children' | 'aria-label' | 'aria-labelledby' | 'aria-disabled' | 'aria-describedby'
	> {
		/** Accessible name for the trigger when there is no visible `label`. */
		ariaLabel?: string;

		/** Id of the element that names the trigger. */
		ariaLabelledby?: string;

		/** Holds the trigger back while it stays focusable. */
		ariaDisabled?: ChildlessSelectProps['aria-disabled'];

		/** Ids that describe the trigger, listed after the hint's. */
		ariaDescribedby?: string;

		/** Disable the label's hint button. */
		disabled?: boolean;
	}

	const {
		placeholder,
		label,
		hint,
		ariaLabel,
		ariaLabelledby,
		ariaDisabled,
		ariaDescribedby,
		disabled,
		class: triggerClasses
	}: Props = $props();

	const generatedId = $props.id();
	const triggerId = $derived(label ? generatedId : undefined);
	const hintedName = $derived(hint ? ariaLabel : undefined);
	const hintId = $derived.by(() => {
		if (label && hint) return hintIdFor(generatedId);
		return hintedName ? generatedId : undefined;
	});
	const describedBy = $derived(joinDescribedBy([hintId, ariaDescribedby]));
</script>

{#snippet trigger(widthClasses: string)}
	<SelectTrigger
		id={triggerId}
		class={[widthClasses, triggerClasses]}
		aria-label={ariaLabel}
		aria-labelledby={ariaLabelledby}
		aria-describedby={describedBy}
		aria-disabled={ariaDisabled}
	>
		<SelectValue {placeholder} />
	</SelectTrigger>
{/snippet}
{#if label}
	<div class="flex w-full items-center gap-2">
		<ControlLabel for={generatedId} {label} {hint} {disabled} />
		{@render trigger('min-w-0 flex-1')}
	</div>
{:else if hint && hintedName}
	<div class="flex w-full items-center gap-1">
		{@render trigger('min-w-0 flex-1')}
		<Hint label={hintedName} {hint} descriptionId={generatedId} />
	</div>
{:else}
	{@render trigger('w-full')}
{/if}
<SelectContent>
	<SelectViewport>
		<SelectItems />
	</SelectViewport>
</SelectContent>
