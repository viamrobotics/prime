<!--
@component
A number on a range: a native `<input type="range">` with a
[`NumberField`](../NumberField/NumberField.svelte) readout beside it. A drag writes `value` on
every pointer move, so a function binding sees each intermediate value and can throttle or veto.
The visible `label` names both the range and the readout. Without it, pass `aria-label` or `aria-labelledby`.

```svelte
<Slider label="Opacity" min={0} max={1} step={0.01} bind:value={opacity} />
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAttributes } from 'svelte/elements';
	import type { AccessibleName } from '../accessible-name.ts';

	import { type FieldState, FieldStates } from '@viamrobotics/prime-ui';

	import { hintIdFor, joinDescribedBy } from '../Hint/described-by.ts';
	import { disabledLabelClasses } from '../Hint/disabled-label-classes.ts';
	import Hint from '../Hint/Hint.svelte';
	import NumberField from '../NumberField/NumberField.svelte';
	import { longestValueLength } from '../NumberField/number-step.ts';

	interface Props extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'class' | 'children' | 'aria-label' | 'aria-labelledby'
	> {
		/** Current value. */
		value: number;

		/** Visible label, rendered before the range. Without it, pass `aria-label` or `aria-labelledby`. */
		label?: string;

		/**
		 * Help text, shown in a tooltip from an info button beside the label, and the control's
		 * accessible description. Needs a visible `label`.
		 */
		hint?: string;

		/** Accessible name for the range and the readout when there is no visible `label`. */
		'aria-label'?: string;

		/** Id of the element that names the range and the readout when there is no visible `label`. */
		'aria-labelledby'?: string;

		/**
		 * Ids of elements that describe the range and the readout, such as the reason the control is
		 * held back. Joined with the hint's id.
		 */
		'aria-describedby'?: string;

		/**
		 * Hold the range and the readout back while they stay focusable and in the tab order. A key,
		 * a drag, or a track click writes nothing, and the readout is `readonly`. Unlike `disabled`,
		 * it keeps the tooltip and the described-by reason reachable.
		 */
		'aria-disabled'?: boolean | 'true' | 'false';

		/** The range's lowest value. @default 0 */
		min?: number;

		/** The range's highest value. @default 100 */
		max?: number;

		/** The amount one key press moves the value, and the granularity of a drag. @default 1 */
		step?: number;

		/** Text such as a unit, drawn inside the right edge of the readout. */
		suffix?: string;

		/**
		 * Content drawn inside the right edge of the readout, after any `suffix`, such as an icon
		 * button that acts on this value.
		 */
		trailing?: Snippet;

		/**
		 * Contextual state, drawn on the readout. `warn` draws the `warning-dark` border. `error`
		 * draws the `danger-dark` border and sets `aria-invalid` on the range and the readout. `info`
		 * changes no border.
		 */
		state?: FieldState;

		/** Disable the range and the readout. */
		disabled?: boolean;

		/** Classes for the root element, which holds the label, the range, and the readout. */
		class?: ClassValue;
	}

	let {
		value = $bindable(),
		label,
		hint,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		'aria-describedby': ariaDescribedby,
		'aria-disabled': ariaDisabled,
		min = 0,
		max = 100,
		step = 1,
		suffix,
		trailing,
		state,
		disabled,
		class: extraClasses,
		...restProps
	}: Props & AccessibleName = $props();

	const READOUT_CARET_ROOM_PX = 2;

	const id = $props.id();
	const hintId = hintIdFor(id);
	// The readout's text box is as wide as the longest value in the range, so no value clips. The
	// width is content-box, so the frame and a suffix add to it instead of eating into it.
	const readoutStyle = $derived(
		`box-sizing: content-box; width: calc(${longestValueLength(min, max, step)}ch + ${READOUT_CARET_ROOM_PX}px)`
	);
	const describedBy = $derived(
		joinDescribedBy([ariaDescribedby, label && hint ? hintId : undefined])
	);
	const heldBack = $derived(ariaDisabled === true || ariaDisabled === 'true');
	const LOCKED_KEYS = new Set([
		'ArrowUp',
		'ArrowDown',
		'ArrowLeft',
		'ArrowRight',
		'Home',
		'End',
		'PageUp',
		'PageDown'
	]);

	function holdKeys(event: KeyboardEvent) {
		if (heldBack && LOCKED_KEYS.has(event.key)) event.preventDefault();
	}

	// A drag or a track click writes `value` on every input event. The range shows `value` again
	// after each one, so a held-back or vetoed move snaps back.
	function writeFromRange(event: Event & { currentTarget: HTMLInputElement }) {
		const range = event.currentTarget;
		if (!heldBack) value = range.valueAsNumber;
		range.value = String(value);
	}
	const readoutName = $derived.by(() => {
		const name = label ?? ariaLabel;
		if (name) return { 'aria-label': name };
		// AccessibleName guarantees a name here, but destructuring drops that narrowing.
		return { 'aria-labelledby': ariaLabelledby ?? '' };
	});
</script>

<div {...restProps} class={['field-row', extraClasses]}>
	{#if label}
		<span class="flex min-w-0 shrink-0 items-center gap-2">
			<label for={id} class={['control-label', disabledLabelClasses(disabled || heldBack)]}
				>{label}</label
			>
			{#if hint}
				<Hint {label} {hint} descriptionId={hintId} {disabled} />
			{/if}
		</span>
	{/if}
	<!-- The range and its readout share one cell, the control column of a `field-grid`. -->
	<div class="flex min-w-0 flex-1 items-center gap-2">
		<input
			{id}
			type="range"
			aria-label={label ? undefined : ariaLabel}
			aria-labelledby={label ? undefined : ariaLabelledby}
			aria-describedby={describedBy}
			aria-invalid={state === FieldStates.Error || undefined}
			{min}
			{max}
			{step}
			{disabled}
			aria-disabled={heldBack || undefined}
			{value}
			oninput={writeFromRange}
			onkeydown={holdKeys}
			class={[
				'min-h-6 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent',
				'slider-thumb-gray-7 slider-track-gray-3 aria-invalid:slider-track-danger-dark',
				'[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full',
				'slider-thumb-h-3 slider-thumb-w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:rounded-full',
				'[&::-webkit-slider-thumb]:appearance-none',
				'focus-ring',
				'disabled:cursor-not-allowed disabled:slider-thumb-disabled-dark disabled:slider-track-disabled-light',
				'aria-disabled:cursor-not-allowed aria-disabled:slider-thumb-disabled-dark aria-disabled:slider-track-disabled-light'
			]}
		/>
		<NumberField
			{...readoutName}
			aria-describedby={describedBy}
			{min}
			{max}
			{step}
			{suffix}
			{trailing}
			{state}
			{disabled}
			aria-disabled={heldBack || undefined}
			readonly={heldBack}
			style={readoutStyle}
			class="min-w-16 shrink-0"
			bind:value={
				() => value,
				(next) => {
					if (next !== undefined) value = next;
				}
			}
		/>
	</div>
</div>
