<!--
@component
The visible label of a labeled control, wearing `control-label`, followed by its `Hint` button
when both `label` and `hint` are set. Both sit in one cell, the label column of a `field-grid`,
where a label wider than the column wraps. Renders nothing without a `label`. A `disabled` control
and a control inside a disabled `fieldset` both dim the label.

```svelte
<ControlLabel for={id} label="Speed" hint="Fraction of full power" />
```
-->
<script lang="ts">
	import type { ClassValue, HTMLLabelAttributes } from 'svelte/elements';

	import { formatHintId } from './described-by.ts';
	import { buildDisabledLabelClasses } from './disabled-label-classes.ts';
	import Hint from './Hint.svelte';

	interface Props extends Omit<HTMLLabelAttributes, 'for' | 'class' | 'children'> {
		/** The id of the control the label names. */
		for: string;

		/** The visible label text. */
		label?: string;

		/** Help text for the `Hint` beside the label. Needs a `label`. */
		hint?: string;

		/** Dim the label and disable the hint button. */
		disabled?: boolean;

		/** Extra classes for the `<label>`. */
		class?: ClassValue;
	}

	const {
		for: controlId,
		label,
		hint,
		disabled,
		class: extraClasses,
		...restProps
	}: Props = $props();
</script>

{#if label}
	<span class="flex min-w-0 shrink-0 items-center gap-2">
		<label
			{...restProps}
			class={[
				'flex min-h-6 min-w-6 items-center control-label',
				buildDisabledLabelClasses(disabled),
				extraClasses
			]}
			for={controlId}
		>
			{label}
		</label>
		{#if hint}
			<Hint {label} {hint} descriptionId={formatHintId(controlId)} {disabled} />
		{/if}
	</span>
{/if}
