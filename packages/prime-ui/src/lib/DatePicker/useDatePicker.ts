import { getContext, setContext } from 'svelte';

import type { PickerContext, PickerContextOptions } from './picker-context.ts';

const datePicker = createPickerContext('DatePicker', 'Choose a date');

export const provideDatePicker = datePicker.provide;

export const useDatePicker = datePicker.use;

export function createPickerContext(name: string, defaultCalendarName: string) {
	const key = Symbol(name);

	function provide(options: PickerContextOptions): PickerContext {
		return setContext<PickerContext>(key, {
			get disabled() {
				return options.disabled();
			},
			get required() {
				return options.required();
			},
			get readonly() {
				return options.readonly();
			},
			get open() {
				return options.open();
			},
			get locale() {
				return options.locale();
			},
			get formName() {
				return options.formName?.();
			},
			get calendarLabel() {
				return options.calendarLabel.get();
			},
			set calendarLabel(label) {
				options.calendarLabel.set(label);
			},
			get calendarName() {
				return options.calendarLabel.get() ?? defaultCalendarName;
			}
		});
	}

	function use(): PickerContext | undefined {
		return getContext<PickerContext | undefined>(key);
	}

	return { provide, use };
}
