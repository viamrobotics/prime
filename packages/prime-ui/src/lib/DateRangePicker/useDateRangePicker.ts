import { getContext, setContext } from 'svelte';

import { createPickerContext } from '../DatePicker/useDatePicker.ts';

const DATE_RANGE_PICKER_FRAME_KEY = Symbol('DateRangePickerFrame');

const dateRangePicker = createPickerContext('DateRangePicker', 'Choose a date range');

export const provideDateRangePicker = dateRangePicker.provide;

export const useDateRangePicker = dateRangePicker.use;

/** Shares the attributes bits-ui computes for the range field's root element, which `DateRangePicker.Field` renders. */
export function provideDateRangePickerFrame(props: () => Record<string, unknown>): void {
	setContext(DATE_RANGE_PICKER_FRAME_KEY, props);
}

export function useDateRangePickerFrame(): (() => Record<string, unknown>) | undefined {
	return getContext<(() => Record<string, unknown>) | undefined>(DATE_RANGE_PICKER_FRAME_KEY);
}
