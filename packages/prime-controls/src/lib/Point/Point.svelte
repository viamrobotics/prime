<!--
@component
A 2D, 3D, or 4D vector as one [`NumberField`](../NumberField/NumberField.svelte) per axis. It binds
a `PointValue` and renders `x` and `y`, plus `z` and `w` when they are defined. The
axes share one row while each has room for its value, suffix, and action, and stack one a row in a
narrower box. Where that happens follows the content's width, which varies by platform and by font.
Set `stacking="manual"` to turn the measuring off and lay the row out with `axesClass`, such as a
container query at a width the consumer names. Each axis reserves six characters of value, or the
longest value of its `min` and `max` when both are set. Editing one axis writes a new object with that axis changed and every other axis
as it was. Clearing an axis writes nothing, unless `axes` sets `clearable` for it, which writes that
axis as `undefined`. Its field stays empty while it is being typed in and shows the axis's number
again on blur. An `undefined` axis listed in `axes` renders empty with that axis's `placeholder`,
which shows a value that differs across a selection.

```svelte
<Point label="Position" step={0.1} bind:value={position} />
```
-->
<script lang="ts" generics="T extends Partial<PointValue>">
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAttributes } from 'svelte/elements';
	import type { AccessibleName } from '../accessible-name.ts';

	import type { FieldState } from '@viamrobotics/prime-ui';

	import { formatHintId, joinDescribedBy } from '../Hint/described-by.ts';
	import { buildDisabledLabelClasses } from '../Hint/disabled-label-classes.ts';
	import Hint from '../Hint/Hint.svelte';
	import NumberField from '../NumberField/NumberField.svelte';
	import type { NumberFieldAction } from '../NumberField/number-field-action.ts';
	import {
		AXES,
		type PointAxis,
		type PointAxisOptions,
		type PointStacking,
		type PointValue,
		REQUIRED_AXES
	} from './point.ts';

	import { stackWhenWrapped } from './stack-when-wrapped.ts';

	interface Props extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'class' | 'children' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
	> {
		/** Visible label for the group. Without it, pass `aria-label` or `aria-labelledby`. */
		label?: string;

		/**
		 * Help text, shown in a tooltip from an info button beside the label, and the control's
		 * accessible description. The axis fields take none. Needs a visible `label`.
		 */
		hint?: string;

		/** Accessible name for the group when it has no visible `label`. */
		'aria-label'?: string;

		/** Id of the element that names the group when it has no visible `label`. */
		'aria-labelledby'?: string;

		/** Each axis field's visible label, which is also its scrub handle. @default the uppercase axis name */
		labels?: Partial<Record<PointAxis, string>>;

		/** The minimum value of every axis. */
		min?: number;

		/** The maximum value of every axis. */
		max?: number;

		/** The step of every axis. @default 1 */
		step?: number;

		/** Text such as a unit, drawn inside the right edge of every axis field. */
		suffix?: string;

		/** Contextual state of the whole control, forwarded to every axis field. */
		state?: FieldState;

		/**
		 * What single axes set for themselves: `min`, `max`, `step`, `suffix`, `state`, `describedBy`,
		 * `placeholder`, and `clearable`. An axis listed here uses its own value in place of the
		 * control's, and renders even while its value is `undefined`, so a `z` or `w` that can be
		 * cleared stays on screen.
		 */
		axes?: Partial<Record<PointAxis, PointAxisOptions>>;

		/** Disable every axis. */
		disabled?: boolean;

		/**
		 * How the axes decide where to stack. `'content'` measures them and stacks them one a row
		 * where they stop fitting one row, a width that varies by platform and by font. `'manual'`
		 * measures nothing: the axes are one row that never wraps, and `axesClass` lays it out.
		 * @default 'content'
		 */
		stacking?: PointStacking;

		/** Classes for the root `role="group"` element. */
		class?: ClassValue;

		/**
		 * Classes for the row that holds the axes, a `flex` box with a gap. With
		 * `stacking="manual"` they decide where the axes stack, such as `flex-col @md:flex-row`
		 * inside a container the consumer declares. `Point` declares no container of its own.
		 */
		axesClass?: ClassValue;

		/**
		 * The vector. `x` and `y` always render, and `z` and `w` render when defined or listed in
		 * `axes`. An `undefined` axis renders empty and stays `undefined` in every write, so a write
		 * carries a number only for the axes that have one.
		 */
		value: T;

		/**
		 * Content drawn under one axis field, at that field's width, such as a restore button or a
		 * message about that axis. It receives the axis.
		 */
		details?: Snippet<[axis: PointAxis]>;

		/**
		 * Wraps one axis field, such as in a tooltip that shows a message about that axis. It receives
		 * the axis and the field to render inside the wrapper. Render the field with the id of an
		 * element that describes it, or with nothing. The wrapper takes the axis's width.
		 */
		wrapField?: Snippet<[axis: PointAxis, field: Snippet<[describedBy?: string]>]>;

		/**
		 * The icon button joined to one axis field's right edge, as on `NumberField`, such as a reset
		 * button. It receives the axis and returns that axis's action, or `undefined` for none. The
		 * axes stay stacked until each has room for its button. Set the action's `longestText` when its
		 * `text` changes, so the change never stacks the axes.
		 */
		resolveAction?: (axis: PointAxis) => NumberFieldAction | undefined;
	}

	let {
		label,
		hint,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		labels,
		min,
		max,
		step = 1,
		suffix,
		state,
		axes,
		disabled,
		class: extraClasses,
		stacking = 'content',
		axesClass,
		value = $bindable(),
		details,
		wrapField,
		resolveAction,
		...restProps
	}: Props & AccessibleName = $props();

	const shownAxes = $derived(
		AXES.filter(
			(axis) => REQUIRED_AXES.has(axis) || value[axis] !== undefined || axes?.[axis] !== undefined
		)
	);

	const labelId = $props.id();
	const hintId = formatHintId(labelId);

	function writeAxis(axis: PointAxis, next: number | undefined) {
		value = { ...value, [axis]: next };
	}
</script>

<div
	{...restProps}
	aria-label={label ? undefined : ariaLabel}
	aria-labelledby={label ? labelId : ariaLabelledby}
	class={['relative flex flex-col gap-1', extraClasses]}
	role="group"
	aria-describedby={label && hint ? hintId : undefined}
>
	{#if label}
		{#if hint}
			<div class="flex items-center gap-1">
				<span id={labelId} class={['control-label', buildDisabledLabelClasses(disabled)]}>
					{label}
				</span>
				<Hint {label} {hint} descriptionId={hintId} {disabled} />
			</div>
		{:else}
			<span id={labelId} class={['control-label', buildDisabledLabelClasses(disabled)]}>
				{label}
			</span>
		{/if}
	{/if}
	{#if stacking === 'content'}
		<div class="pointer-events-none absolute inset-x-0 top-0 h-0" {@attach stackWhenWrapped}></div>
	{/if}
	<div
		class={[
			'flex gap-1',
			stacking === 'content' && 'flex-wrap data-stacked:flex-col data-stacked:flex-nowrap',
			axesClass
		]}
		data-point-axes
	>
		{#each shownAxes as axis (axis)}
			<div class="flex flex-1 flex-col gap-1">
				{#snippet field(describedBy?: string)}
					<NumberField
						bind:value={() => value[axis], (next) => writeAxis(axis, next)}
						label={labels?.[axis] ?? axis.toUpperCase()}
						class="min-w-0"
						labelPlacement="inset"
						min={axes?.[axis]?.min ?? min}
						max={axes?.[axis]?.max ?? max}
						step={axes?.[axis]?.step ?? step}
						suffix={axes?.[axis]?.suffix ?? suffix}
						state={axes?.[axis]?.state ?? state}
						placeholder={axes?.[axis]?.placeholder}
						clearable={axes?.[axis]?.clearable}
						{disabled}
						action={resolveAction?.(axis)}
						aria-describedby={joinDescribedBy([axes?.[axis]?.describedBy, describedBy])}
					/>
				{/snippet}
				{#if wrapField}
					{@render wrapField(axis, field)}
				{:else}
					{@render field()}
				{/if}
				{#if details}
					<!-- Inline containment keeps `details` content from widening its axis. -->
					<div class="flex flex-col gap-1 contain-inline-size">{@render details(axis)}</div>
				{/if}
			</div>
		{/each}
	</div>
</div>
