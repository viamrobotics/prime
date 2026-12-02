<!--
@component
A 2D, 3D, or 4D vector as one [`NumberField`](../NumberField/NumberField.svelte) per axis. It binds
a [`PointValue`](./point.ts) and renders `x` and `y`, plus `z` and `w` when they are defined. The
axes share one row while each has room for its value, suffix, and action, and stack one a row in a
narrower box. Each axis reserves six characters of value, or the longest value of its `min` and `max`
when both are set. Editing one axis writes a new object with that axis changed and every other axis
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

	import { hintIdFor } from '../Hint/described-by.ts';
	import { disabledLabelClasses } from '../Hint/disabled-label-classes.ts';
	import Hint from '../Hint/Hint.svelte';
	import NumberField from '../NumberField/NumberField.svelte';
	import type { NumberFieldAction } from '../NumberField/number-field-action.ts';
	import type { PointAxis, PointAxisOptions, PointValue } from './point.ts';

	interface Props extends Omit<
		HTMLAttributes<HTMLDivElement>,
		'class' | 'children' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
	> {
		/**
		 * The vector. `x` and `y` always render, and `z` and `w` render when defined or listed in
		 * `axes`. An `undefined` axis renders empty and stays `undefined` in every write, so a write
		 * carries a number only for the axes that have one.
		 */
		value: T;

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

		/**
		 * Content drawn under one axis field, at that field's width, such as a restore button or a
		 * message about that axis. It receives the axis.
		 */
		details?: Snippet<[axis: PointAxis]>;

		/**
		 * The icon button joined to one axis field's right edge, as on `NumberField`, such as a reset
		 * button. It receives the axis and returns that axis's action, or `undefined` for none. The
		 * axes stay stacked until each has room for its button.
		 */
		action?: (axis: PointAxis) => NumberFieldAction | undefined;

		/** Disable every axis. */
		disabled?: boolean;

		/** Classes for the root `role="group"` element. */
		class?: ClassValue;
	}

	let {
		value = $bindable(),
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
		details,
		action: actionFor,
		disabled,
		class: extraClasses,
		...restProps
	}: Props & AccessibleName = $props();

	const AXES: PointAxis[] = ['x', 'y', 'z', 'w'];
	const REQUIRED_AXES = new Set<PointAxis>(['x', 'y']);
	const shownAxes = $derived(
		AXES.filter(
			(axis) => REQUIRED_AXES.has(axis) || value[axis] !== undefined || axes?.[axis] !== undefined
		)
	);

	const labelId = $props.id();
	const hintId = hintIdFor(labelId);

	// The axes wrap where one no longer fits its value, suffix, and action, and any wrap stacks them
	// all. The sentinel has no height, so stacking never resizes what the observer watches.
	function stackWhenWrapped(sentinel: HTMLElement) {
		const row = sentinel.nextElementSibling as HTMLElement;

		function restack() {
			row.removeAttribute('data-stacked');
			const tops = new Set(
				Array.from(row.children, (column) => column.getBoundingClientRect().top)
			);
			row.toggleAttribute('data-stacked', tops.size > 1);
		}

		const resizes = new ResizeObserver(restack);
		resizes.observe(sentinel);
		const contents = new MutationObserver(restack);
		contents.observe(row, { subtree: true, childList: true, characterData: true });
		document.fonts.addEventListener('loadingdone', restack);

		return () => {
			resizes.disconnect();
			contents.disconnect();
			document.fonts.removeEventListener('loadingdone', restack);
		};
	}

	function writeAxis(axis: PointAxis, next: number | undefined) {
		value = { ...value, [axis]: next };
	}
</script>

<div
	{...restProps}
	role="group"
	aria-labelledby={label ? labelId : ariaLabelledby}
	aria-label={label ? undefined : ariaLabel}
	aria-describedby={label && hint ? hintId : undefined}
	class={['relative flex flex-col gap-1', extraClasses]}
>
	{#if label}
		{#if hint}
			<div class="flex items-center gap-1">
				<span id={labelId} class={['control-label', disabledLabelClasses(disabled)]}>{label}</span>
				<Hint {label} {hint} descriptionId={hintId} {disabled} />
			</div>
		{:else}
			<span id={labelId} class={['control-label', disabledLabelClasses(disabled)]}>{label}</span>
		{/if}
	{/if}
	<div {@attach stackWhenWrapped} class="pointer-events-none absolute inset-x-0 top-0 h-0"></div>
	<div data-point-axes class="flex flex-wrap gap-1 data-stacked:flex-col data-stacked:flex-nowrap">
		{#each shownAxes as axis (axis)}
			<div class="flex flex-1 flex-col gap-1">
				<NumberField
					label={labels?.[axis] ?? axis.toUpperCase()}
					labelPlacement="inset"
					aria-describedby={axes?.[axis]?.describedBy}
					min={axes?.[axis]?.min ?? min}
					max={axes?.[axis]?.max ?? max}
					step={axes?.[axis]?.step ?? step}
					suffix={axes?.[axis]?.suffix ?? suffix}
					state={axes?.[axis]?.state ?? state}
					placeholder={axes?.[axis]?.placeholder}
					clearable={axes?.[axis]?.clearable}
					{disabled}
					class="min-w-0"
					action={actionFor?.(axis)}
					bind:value={() => value[axis], (next) => writeAxis(axis, next)}
				/>
				{#if details}
					<!-- Inline containment keeps `details` content from widening its axis. -->
					<div class="flex flex-col gap-1 contain-inline-size">{@render details(axis)}</div>
				{/if}
			</div>
		{/each}
	</div>
</div>
