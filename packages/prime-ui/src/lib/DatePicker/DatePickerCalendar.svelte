<!--
@component
The month calendar of a [`DatePicker`](./DatePicker.svelte): a header with the previous and next
month buttons around the month heading, the weekday names, and the day grid. Render it inside
[`DatePicker.Content`](./DatePickerContent.svelte).

Arrow keys move between days, and Enter or Space selects the focused day. The header buttons
change the month, and their names ("Last month" and "Next month" in `en-US`) follow the
picker's `locale`. The `previousChevron` and `nextChevron` snippets replace the buttons'
chevrons. The calendar's accessible name is its `aria-label` followed by the month on show.

```svelte
<DatePicker.Content>
	<DatePicker.Calendar aria-label="Choose a start date" />
</DatePicker.Content>
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import { mdiChevronLeft, mdiChevronRight } from '@mdi/js';
	import { DatePicker } from 'bits-ui';

	import Icon from '../Icon/Icon.svelte';
	import { formatMonthButtonName } from './month-button-name.ts';
	import { useDatePicker } from './useDatePicker.ts';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Element id. `null` is not accepted. */
		id?: string;

		/**
		 * The calendar's accessible name, which the panel takes too. The month on show is appended
		 * to the calendar's.
		 * @default 'Choose a date'
		 */
		'aria-label'?: string;

		/** Replaces the chevron in the previous month button. */
		previousChevron?: Snippet;

		/** Replaces the chevron in the next month button. */
		nextChevron?: Snippet;
	}

	const {
		class: extraClasses,
		'aria-label': label,
		previousChevron,
		nextChevron,
		...restProps
	}: Props = $props();

	const picker = useDatePicker();

	$effect(() => {
		if (!picker) return;
		picker.calendarLabel = label;
		return () => {
			picker.calendarLabel = undefined;
		};
	});

	const previousMonthName = $derived(formatMonthButtonName(-1, picker?.locale));
	const nextMonthName = $derived(formatMonthButtonName(1, picker?.locale));
</script>

<DatePicker.Calendar class={['text-sm text-default select-none', extraClasses]} {...restProps}>
	{#snippet children({ months, weekdays })}
		<DatePicker.Header class="mb-2 flex items-center justify-between gap-2">
			<DatePicker.PrevButton class="calendar-nav">
				{#snippet child({ props })}
					<button {...props} aria-label={previousMonthName}>
						{#if previousChevron}
							{@render previousChevron()}
						{:else}
							<Icon icon={mdiChevronLeft} size="base" />
						{/if}
					</button>
				{/snippet}
			</DatePicker.PrevButton>
			<DatePicker.Heading class="font-medium text-heading" />
			<DatePicker.NextButton class="calendar-nav">
				{#snippet child({ props })}
					<button {...props} aria-label={nextMonthName}>
						{#if nextChevron}
							{@render nextChevron()}
						{:else}
							<Icon icon={mdiChevronRight} size="base" />
						{/if}
					</button>
				{/snippet}
			</DatePicker.NextButton>
		</DatePicker.Header>
		{#each months as month (month.value.toString())}
			<DatePicker.Grid class="border-collapse">
				<DatePicker.GridHead>
					<DatePicker.GridRow class="flex">
						{#each weekdays as weekday, index (index)}
							<DatePicker.HeadCell class="calendar-weekday">
								{weekday}
							</DatePicker.HeadCell>
						{/each}
					</DatePicker.GridRow>
				</DatePicker.GridHead>
				<DatePicker.GridBody>
					{#each month.weeks as week (week[0]?.toString())}
						<DatePicker.GridRow class="flex">
							{#each week as date (date.toString())}
								<DatePicker.Cell {date} month={month.value} class="p-0">
									<DatePicker.Day class="calendar-day" />
								</DatePicker.Cell>
							{/each}
						</DatePicker.GridRow>
					{/each}
				</DatePicker.GridBody>
			</DatePicker.Grid>
		{/each}
	{/snippet}
</DatePicker.Calendar>
