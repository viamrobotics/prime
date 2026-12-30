<!--
@component
A compact number field for tool panels: a native `<input type="number">` that steps by keyboard and,
when it has a visible `label`, scrubs by dragging that label sideways. A scrub writes `value` on
every pointer move, so a function binding sees each intermediate value and can throttle or veto.
ArrowUp and ArrowDown step by `step`, and a scrub moves `step` per pixel. A value off the step grid
snaps to the next point on it in that direction, so 7.5 at step 1 goes to 8 or 7, as the stepper
buttons do. Hold Shift for 10 times that and Alt for a tenth. Both clamp to `min` and `max`, while
typing stays unclamped. Up and down buttons at the frame's right edge step one `step` on a pointer
press, with no modifier, and repeat while held. They take width from the value while they show, so a
`suffix` sits at the frame's right edge at rest and the field keeps its own width. The input never
narrows below six characters, or below the longest value of `min` and `max` when both are set. While
the input has focus it holds the number it had when focus arrived, then shows what was typed, so a
`value` that changes from outside does not rewrite it before or during typing. Every typed number is
written, so a function binding may clamp or reject it without rewriting the field mid-entry, and an
empty field writes nothing unless `clearable` is set. On blur the field shows `value` again.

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
	import { formatHintId, joinDescribedBy } from '../Hint/described-by.ts';
	import Hint from '../Hint/Hint.svelte';
	import {
		CARET_ROOM_PX,
		DEFAULT_VALUE_CHARACTERS,
		PLACEMENT_CLASSES,
		SCRUB_THRESHOLD_PX,
		STEP_KEYS,
		STEPPER_ROOM_CLASSES,
		swallowNextClick
	} from './number-field.ts';

	import {
		type Bounds,
		type Modifiers,
		clamp,
		countLongestValueCharacters,
		settle,
		resolveStartingValue,
		resolveStepMultiplier,
		computeStepTarget
	} from './number-step.ts';

	interface Props extends Omit<
		HTMLInputAttributes,
		'value' | 'min' | 'max' | 'step' | 'type' | 'children' | 'class'
	> {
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
		 * tooltip. Its `text` draws beside the icon and widens it. In a `field-grid` it shares the control column with the frame, so the label column
		 * stays lined up.
		 */
		action?: NumberFieldAction;

		/**
		 * Contextual state. `warn` draws the `warning-dark` border. `error` draws the `danger-dark`
		 * border and sets `aria-invalid`. `info` changes no border.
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

		/**
		 * Current value. `undefined` renders an empty field. Typing writes each number, and writes
		 * `undefined` only when `clearable` is set. The field shows `value` again on blur.
		 */
		value?: number;
	}

	let {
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
		value = $bindable(),
		disabled,
		readonly,
		onkeydown: consumerOnkeydown,
		oninput: consumerOninput,
		onfocus: consumerOnfocus,
		onblur: consumerOnblur,
		'aria-describedby': ariaDescribedby,
		...restProps
	}: Props & AccessibleName = $props();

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

	const hintId = $derived(formatHintId(id));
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
			? countLongestValueCharacters(min, max, step)
			: DEFAULT_VALUE_CHARACTERS
	);

	// The draft starts at focus, not at the first key, since a rewrite of the input drops the user's
	// selection. It also keeps a binding that clamps the 1 of 150 from rewriting the input mid-entry.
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

	function oninput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		consumerOninput?.(event);
		const input = event.currentTarget;
		// A lone `-` or `1e` reads as an empty value too, and the user is still typing.
		if (clearable && input.value === '' && !input.validity.badInput && value !== undefined) {
			value = undefined;
		}
	}

	function onfocus(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = true;
		draft = { value };
		consumerOnfocus?.(event);
	}

	function onblur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = false;
		draft = undefined;
		consumerOnblur?.(event);
	}

	function stepBy(direction: number, modifiers: Modifiers) {
		if (isLocked) return;
		const multiplier = resolveStepMultiplier(modifiers);
		const base = resolveStartingValue(shown, bounds);
		write(
			settle(computeStepTarget(base, direction, step, multiplier, bounds), step, multiplier, bounds)
		);
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		consumerOnkeydown?.(event);
		const direction = STEP_KEYS[event.key];
		if (event.defaultPrevented || direction === undefined || isLocked) return;

		event.preventDefault();
		stepBy(direction, event);
	}

	function onactionclick(event: MouseEvent) {
		if (action?.disabled) return;
		action?.onclick(event);
	}

	function onlabelpointerdown(event: PointerEvent & { currentTarget: HTMLLabelElement }) {
		const label = event.currentTarget;
		if (event.button !== 0 || isLocked || label.control?.matches(':disabled')) return;

		const pointerId = event.pointerId;
		const pressX = event.clientX;
		let lastX = pressX;
		let isScrubbing = false;
		let accumulated = resolveStartingValue(shown, bounds);
		const controller = new AbortController();
		const options = { capture: true, signal: controller.signal };

		function onpointermove(move: PointerEvent) {
			if (move.pointerId !== pointerId) return;
			if (!isScrubbing && Math.abs(move.clientX - pressX) < SCRUB_THRESHOLD_PX) return;

			isScrubbing = true;
			const multiplier = resolveStepMultiplier(move);
			accumulated = clamp(accumulated + (move.clientX - lastX) * step * multiplier, bounds);
			lastX = move.clientX;
			write(settle(accumulated, step, multiplier, bounds));
		}

		function onpointerend(end: PointerEvent) {
			if (end.pointerId !== pointerId) return;
			controller.abort();
			if (isScrubbing) swallowNextClick(label);
		}

		// Window listeners follow the pointer off the label, and attach synchronously so the first move is not missed.
		window.addEventListener('pointermove', onpointermove, options);
		window.addEventListener('pointerup', onpointerend, options);
		window.addEventListener('pointercancel', onpointerend, options);
	}
</script>

{#snippet inputFrame()}
	<Input.Group class={[placementClasses.group, STEPPER_ROOM_CLASSES]}>
		<!-- `flex-1` lays the input out from zero, so its width sets only the field's content size. The floor needs `!` to outrank the `min-width` that the `input` utility sets on a grouped input. -->
		<NumberInput
			{...restProps}
			bind:value={() => shown, writeTyped}
			{id}
			class="w-[calc(var(--number-field-value-width)+var(--number-field-stepper-room))] min-w-(--number-field-value-width)! flex-1"
			{min}
			{max}
			{step}
			{disabled}
			{readonly}
			state={fieldState}
			aria-describedby={describedBy}
			{onkeydown}
			{oninput}
			{onfocus}
			{onblur}
		/>
		{#if suffix}
			<span id={suffixId} class="shrink-0 text-subtle-2">{suffix}</span>
		{/if}
		<NumberInput.Stepper />
	</Input.Group>
{/snippet}

<div
	class={[placementClasses.root, extraClasses]}
	style:--number-field-value-width="calc({valueCharacters}ch + {CARET_ROOM_PX}px)"
>
	<ControlLabel
		{label}
		class={[
			placementClasses.label,
			!isLocked &&
				'cursor-ew-resize touch-none select-none in-disabled:cursor-auto in-disabled:touch-auto in-disabled:select-auto'
		]}
		for={id}
		hint={labelPlacement === 'outside' ? hint : undefined}
		disabled={Boolean(disabled)}
		onpointerdown={onlabelpointerdown}
	/>
	{#if action}
		<!-- A `field-row` gives its last child the control column, so the action shares that cell with the frame. -->
		<div class="button-group min-w-0 flex-1">
			{@render inputFrame()}
			<Tooltip disabled={Boolean(disabled)}>
				<Tooltip.Trigger class="flex shrink-0">
					<!-- The tooltip's trigger span is the group's child, so the button squares its own joined corners. -->
					<button
						aria-label={action.label}
						class={[
							'icon-button h-auto rounded-s-none button-outline',
							action.text ? 'w-auto gap-1 px-1.5' : 'w-6.5'
						]}
						type="button"
						{disabled}
						aria-disabled={action.disabled || undefined}
						onclick={onactionclick}
					>
						<Icon icon={action.icon} size="sm" />
						{#if action.text}
							<!-- The hidden longest text shares the visible text's cell, so the cell is as wide as the wider of the two. -->
							<span
								class="grid text-right font-roboto-mono text-xs whitespace-nowrap tabular-nums *:col-start-1 *:row-start-1"
							>
								<span>{action.text}</span>
								{#if action.longestText}
									<span class="invisible" aria-hidden="true">{action.longestText}</span>
								{/if}
							</span>
						{/if}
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
		<Hint {label} class="ml-1" {hint} descriptionId={hintId} disabled={Boolean(disabled)} />
	{/if}
</div>
