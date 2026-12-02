<!--
@component
A compact number field for tool panels: a native `<input type="number">` that steps by keyboard and,
when it has a visible `label`, scrubs by dragging that label sideways. A scrub writes `value` on
every pointer move, so a function binding sees each intermediate value and can throttle or veto.
ArrowUp and ArrowDown step by `step`, and a scrub moves `step` per pixel. A value off the step grid
snaps to the next point on it in that direction, so 7.5 at step 1 goes to 8 or 7, as the stepper
buttons do. Hold Shift for 10 times that and Alt for a tenth. Both clamp to `min` and `max`, while
typing stays unclamped. Up and down buttons at the frame's right edge step one `step` on a pointer
press, with no modifier, and repeat while held. The input never narrows below six characters, or
below the longest value of `min` and `max` when both are set. While the input has focus it shows what was typed:
every typed number is written, so a function binding may clamp or reject it without rewriting the
field mid-entry, and an empty field writes nothing unless `clearable` is set. On blur the field
shows `value` again.

```svelte
<NumberField label="Speed" min={0} max={10} step={0.1} bind:value />
```
-->
<script lang="ts">
	import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
	import type { AccessibleName } from '../accessible-name.ts';
	import type { NumberFieldAction } from './number-field-action.ts';

	import { type FieldState, Icon, Input, NumberInput, Tooltip } from '@viamrobotics/prime-ui';

	import ControlLabel from '../Hint/ControlLabel.svelte';
	import { hintIdFor, joinDescribedBy } from '../Hint/described-by.ts';
	import Hint from '../Hint/Hint.svelte';
	import {
		type Bounds,
		clamp,
		longestValueLength,
		settle,
		startingValue,
		stepMultiplier,
		stepTarget
	} from './number-step.ts';

	interface Props extends Omit<
		HTMLInputAttributes,
		'value' | 'min' | 'max' | 'step' | 'type' | 'children' | 'class'
	> {
		/**
		 * Current value. `undefined` renders an empty field. Typing writes each number, and writes
		 * `undefined` only when `clearable` is set. The field shows `value` again on blur.
		 */
		value?: number;

		/**
		 * Write `undefined` when the user empties the field, so a bound `number | undefined` can mean
		 * unset. A partial number such as a lone `-` is not empty and writes nothing. Leave it off for
		 * a bound `number`, which never receives `undefined`. @default false
		 */
		clearable?: boolean;

		/**
		 * Visible label, rendered before the input. Dragging it sideways scrubs the value. Without
		 * it, pass `aria-label` or `aria-labelledby`, and the field does not scrub.
		 */
		label?: string;

		/**
		 * Help text, shown in a tooltip from an info button beside the label, and the control's
		 * accessible description. Needs a visible `label`.
		 */
		hint?: string;

		/**
		 * Short text such as a unit, drawn after the value and part of the control's accessible
		 * description.
		 */
		suffix?: string;

		/**
		 * An icon button joined to the frame's right edge, after the stepper, such as a reset button.
		 * It shares the frame's border, is square at the frame's height, and shows its `label` in a
		 * tooltip. In a `field-grid` it shares the control column with the frame, so the label column
		 * stays lined up.
		 */
		action?: NumberFieldAction;

		/**
		 * Contextual state. `warn` draws the `warning-dark` border. `error` draws the `danger-dark`
		 * border and sets `aria-invalid`. `info` changes no border. The input sits in a prime-ui
		 * `Input.Group`, which wears the border.
		 */
		state?: FieldState;

		/** The minimum value a scrub or a key press reaches. */
		min?: number;

		/** The maximum value a scrub or a key press reaches. */
		max?: number;

		/**
		 * The amount one key press or one pixel of scrub moves the value. Shift multiplies it by 10
		 * and Alt by 0.1. @default 1
		 */
		step?: number;

		/**
		 * Where the visible `label` sits. `'outside'` puts it before the input. `'inset'` draws it
		 * inside the input's left edge as a prefix, which fits a short label such as one axis
		 * letter. @default 'outside'
		 */
		labelPlacement?: 'outside' | 'inset';

		/** Classes for the root element, which holds the label and the input. */
		class?: ClassValue;
	}

	let {
		value = $bindable(),
		clearable = false,
		label,
		hint,
		suffix,
		action,
		state: fieldState,
		labelPlacement = 'outside',
		min,
		max,
		step = 1,
		id: providedId,
		class: extraClasses,
		disabled,
		readonly,
		onkeydown,
		oninput,
		onfocus,
		onblur,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: Props & AccessibleName = $props();

	const PLACEMENT_CLASSES = {
		outside: {
			root: 'field-row',
			label: '',
			group: 'min-w-0 flex-1 input-compact'
		},
		inset: {
			root: 'relative isolate flex items-center',
			label: 'absolute top-1/2 left-px z-10 h-6 -translate-y-1/2 justify-center',
			// `input-compact` sets its padding on a doubled class, which outranks a plain `pl-*` utility.
			group: 'min-w-0 flex-1 input-compact pl-7!'
		}
	} as const;

	// Zero width drops the native input's default size, so the floor alone is the field's narrowest
	// value room. The `input` utility zeroes a grouped input's `min-width` from a child selector,
	// which outranks a plain `min-w-*` utility.
	const INPUT_CLASS = 'w-0 min-w-[calc(var(--number-field-value-ch)*1ch)]! flex-1';
	const DEFAULT_VALUE_CHARACTERS = 6;
	const ACTION_CELL_CLASS = 'button-group min-w-0 flex-1';
	// The tooltip's trigger span is the group's child, so the button squares its own joined corners.
	const ACTION_BUTTON_CLASS = 'icon-button button-outline h-auto w-6.5 rounded-s-none';

	const SCRUB_CLASSES =
		'cursor-ew-resize touch-none select-none in-disabled:cursor-auto in-disabled:touch-auto in-disabled:select-auto';

	const SCRUB_THRESHOLD_PX = 4;
	const STEP_KEYS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1 };

	const generatedId = $props.id();
	const id = $derived(providedId ?? generatedId);
	const bounds: Bounds = {
		get min() {
			return min;
		},
		get max() {
			return max;
		}
	};
	const hintId = $derived(hintIdFor(id));
	const suffixId = $derived(`${id}-suffix`);
	const describedBy = $derived(
		joinDescribedBy([
			ariaDescribedby,
			Boolean(label && hint) && hintId,
			Boolean(suffix) && suffixId
		])
	);
	const isLocked = $derived(Boolean(disabled) || Boolean(readonly));
	const placementClasses = $derived(PLACEMENT_CLASSES[labelPlacement]);
	const valueCharacters = $derived(
		min !== undefined && max !== undefined
			? longestValueLength(min, max, step)
			: DEFAULT_VALUE_CHARACTERS
	);

	// While focused, the field shows the typed draft, so a binding that clamps or rejects a partial
	// number such as the 1 of 150 does not rewrite the input mid-entry.
	let isFocused = $state(false);
	let draft = $state<{ value: number | undefined }>();
	const shown = $derived(isFocused && draft ? draft.value : value);

	function write(next: number) {
		draft = undefined;
		if (next !== value) value = next;
	}

	function writeTyped(next: number | undefined) {
		if (isFocused) draft = { value: next };
		if (next !== undefined && next !== value) value = next;
	}

	function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		oninput?.(event);
		const input = event.currentTarget;
		// A lone `-` or `1e` reads as an empty value too, and the user is still typing.
		if (clearable && input.value === '' && !input.validity.badInput && value !== undefined) {
			value = undefined;
		}
	}

	function handleFocus(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = true;
		draft = undefined;
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = false;
		draft = undefined;
		onblur?.(event);
	}

	function stepBy(direction: number, modifiers: { shiftKey: boolean; altKey: boolean }) {
		if (isLocked) return;
		const multiplier = stepMultiplier(modifiers);
		const base = startingValue(shown, bounds);
		write(settle(stepTarget(base, direction, step, multiplier, bounds), step, multiplier, bounds));
	}

	function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		onkeydown?.(event);
		const direction = STEP_KEYS[event.key];
		if (event.defaultPrevented || direction === undefined || isLocked) return;

		event.preventDefault();
		stepBy(direction, event);
	}

	function handleActionClick(event: MouseEvent) {
		if (action?.disabled) return;
		action?.onclick(event);
	}

	function swallowNextClick(label: HTMLLabelElement) {
		const controller = new AbortController();
		label.addEventListener(
			'click',
			(event) => {
				event.preventDefault();
				event.stopPropagation();
			},
			{ capture: true, once: true, signal: controller.signal }
		);
		// The click follows the release in the same task, so one that never comes must not swallow a later click.
		setTimeout(() => controller.abort());
	}

	function handleLabelPointerdown(event: PointerEvent & { currentTarget: HTMLLabelElement }) {
		const label = event.currentTarget;
		if (event.button !== 0 || isLocked || label.control?.matches(':disabled')) return;

		const pointerId = event.pointerId;
		const pressX = event.clientX;
		let lastX = pressX;
		let isScrubbing = false;
		let accumulated = startingValue(shown, bounds);
		const controller = new AbortController();
		const options = { capture: true, signal: controller.signal };

		function handlePointermove(move: PointerEvent) {
			if (move.pointerId !== pointerId) return;
			if (!isScrubbing && Math.abs(move.clientX - pressX) < SCRUB_THRESHOLD_PX) return;

			isScrubbing = true;
			const multiplier = stepMultiplier(move);
			accumulated = clamp(accumulated + (move.clientX - lastX) * step * multiplier, bounds);
			lastX = move.clientX;
			write(settle(accumulated, step, multiplier, bounds));
		}

		function handlePointerend(end: PointerEvent) {
			if (end.pointerId !== pointerId) return;
			controller.abort();
			if (isScrubbing) swallowNextClick(label);
		}

		// Window listeners follow the pointer off the label, and attach synchronously so the first move is not missed.
		window.addEventListener('pointermove', handlePointermove, options);
		window.addEventListener('pointerup', handlePointerend, options);
		window.addEventListener('pointercancel', handlePointerend, options);
	}
</script>

{#snippet inputFrame()}
	<Input.Group class={placementClasses.group}>
		<NumberInput
			{...restProps}
			{id}
			{min}
			{max}
			{step}
			{disabled}
			{readonly}
			state={fieldState}
			aria-describedby={describedBy}
			bind:value={() => shown, writeTyped}
			onkeydown={handleKeydown}
			oninput={handleInput}
			onfocus={handleFocus}
			onblur={handleBlur}
			class={INPUT_CLASS}
		/>
		{#if suffix}
			<span id={suffixId} class="shrink-0 text-subtle-2">{suffix}</span>
		{/if}
		<NumberInput.Stepper />
	</Input.Group>
{/snippet}

<div class={[placementClasses.root, extraClasses]} style:--number-field-value-ch={valueCharacters}>
	<ControlLabel
		for={id}
		{label}
		hint={labelPlacement === 'outside' ? hint : undefined}
		disabled={Boolean(disabled)}
		class={[placementClasses.label, !isLocked && SCRUB_CLASSES]}
		onpointerdown={handleLabelPointerdown}
	/>
	{#if action}
		<!-- A `field-row` gives its last child the control column, so the action shares that cell with the frame. -->
		<div class={ACTION_CELL_CLASS}>
			{@render inputFrame()}
			<Tooltip disabled={Boolean(disabled)}>
				<Tooltip.Trigger class="flex shrink-0">
					<button
						type="button"
						aria-label={action.label}
						aria-disabled={action.disabled || undefined}
						{disabled}
						onclick={handleActionClick}
						class={ACTION_BUTTON_CLASS}
					>
						<Icon icon={action.icon} size="sm" />
					</button>
				</Tooltip.Trigger>
				<Tooltip.Content>{action.label}</Tooltip.Content>
			</Tooltip>
		</div>
	{:else}
		{@render inputFrame()}
	{/if}
	<!-- An inset label sits inside the input's left edge, so its hint goes after the input. -->
	{#if label && hint && labelPlacement === 'inset'}
		<Hint {label} {hint} descriptionId={hintId} disabled={Boolean(disabled)} class="ml-1" />
	{/if}
</div>
