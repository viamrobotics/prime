import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { queryCalendar, waitForDay } from '../../../../test/calendar.ts';
import {
	readBackgroundColor,
	readBorderColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { queryButton, queryGroup } from '../../../../test/locators.ts';
import { readOwner } from '../../../../test/readouts.ts';
import BoundDatePicker from './fixtures/BoundDatePicker.svelte';
import ControlledDatePicker from './fixtures/ControlledDatePicker.svelte';
import FormDatePicker from './fixtures/FormDatePicker.svelte';
import UndefinedDatePicker from './fixtures/UndefinedDatePicker.svelte';

function querySegment(container: Element, part: string) {
	return container.querySelector<HTMLElement>(`[data-segment="${part}"]`)!;
}

function readOwnerOpen(container: Element) {
	return container.querySelector('[data-testid="open"]')?.textContent;
}

function readSegmentParts(container: Element) {
	return [...container.querySelectorAll('[role="spinbutton"]')].map((part) =>
		part.getAttribute('data-segment')
	);
}

function readSegmentAttributes(container: Element, attribute: string) {
	return [...container.querySelectorAll('[role="spinbutton"]')].map((part) =>
		part.getAttribute(attribute)
	);
}

function readShownSegments(container: Element) {
	return readSegmentAttributes(container, 'aria-valuetext');
}

function queryForm(container: Element) {
	return container.querySelector('form')!;
}

function readMonthButtonNames() {
	return [...document.querySelectorAll('[role="dialog"] button')].map((button) =>
		button.getAttribute('aria-label')
	);
}

function queryMonthButton(name: string) {
	return document.querySelector<HTMLElement>(`[role="dialog"] button[aria-label="${name}"]`);
}

function readCalendarName() {
	return document.querySelector('[role="application"]')?.getAttribute('aria-label');
}

afterEach(async () => {
	if (queryCalendar()) await userEvent.keyboard('{Escape}');
});

describe('DatePicker', () => {
	it('closes the calendar when Escape is pressed', async () => {
		const { container } = render(BoundDatePicker);
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(queryCalendar(), 'calendar open').toBeTruthy());
		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryCalendar(), 'calendar closed').toBeNull());
	});

	it('shows the bound date in the segments', () => {
		const { container } = render(BoundDatePicker);

		expect(
			['month', 'day', 'year'].map((part) =>
				querySegment(container, part).getAttribute('aria-valuenow')
			)
		).toEqual(['3', '10', '2026']);
	});

	it('wears the shared input frame and its focus ring', () => {
		const { container } = render(BoundDatePicker);

		expect(queryGroup(container).classList.contains('input'), 'input class').toBe(true);
		expect(queryGroup(container).classList.contains('date-field'), 'frame ring').toBe(true);
		expect(queryButton(container).classList.contains('input-button'), 'trigger ring').toBe(true);
	});

	it('names the trigger by default', () => {
		const { container } = render(BoundDatePicker);

		expect(queryButton(container).getAttribute('aria-label')).toBe('Open calendar');
	});

	it('gives the trigger a 24px target', () => {
		const { container } = render(BoundDatePicker);

		expect(getComputedStyle(queryButton(container)).width).toBe('24px');
	});

	it('names the open calendar panel', async () => {
		const { container } = render(BoundDatePicker);

		await userEvent.click(queryButton(container));

		await vi.waitFor(() =>
			expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
				'Choose a date'
			)
		);
	});

	it('does not scroll the page when the calendar opens', async () => {
		document.body.style.paddingBlock = '150vh';
		try {
			const { container } = render(BoundDatePicker);
			queryButton(container).scrollIntoView({ block: 'center' });
			const scrolledTo = window.scrollY;

			await userEvent.click(queryButton(container));
			const selectedDay = await waitForDay('2026-03-10');
			await vi.waitFor(() => expect(document.activeElement).toBe(selectedDay));

			expect(scrolledTo).toBeGreaterThan(0);
			expect(window.scrollY).toBe(scrolledTo);
		} finally {
			document.body.style.paddingBlock = '';
		}
	});

	it('writes the opened calendar to the bound open', async () => {
		const { container } = render(BoundDatePicker);

		await userEvent.click(queryButton(container));

		await vi.waitFor(() => expect(readOwnerOpen(container)).toBe('true'));
	});

	it('orders the segments for the locale', () => {
		const { container } = render(BoundDatePicker, { props: { locale: 'de-DE' } });

		expect(readSegmentParts(container)).toEqual(['day', 'month', 'year']);
	});

	it('adds hour and minute segments at minute granularity', () => {
		const { container } = render(BoundDatePicker, { props: { granularity: 'minute' } });

		expect(readSegmentParts(container)).toEqual(['month', 'day', 'year', 'hour', 'minute']);
	});

	it('renders a hidden form input carrying the ISO date when given a name', () => {
		const { container } = render(BoundDatePicker, { props: { name: 'start' } });

		expect(container.querySelector<HTMLInputElement>('input[name="start"]')?.value).toBe(
			'2026-03-10'
		);
	});

	it('submits an empty value while no date is chosen', () => {
		const { container } = render(UndefinedDatePicker, { props: { name: 'start' } });

		expect(container.querySelector<HTMLInputElement>('input[name="start"]')?.value).toBe('');
	});

	it.each([
		{ disabled: false, submitted: '2026-03-10' },
		{ disabled: true, submitted: null }
	])('disabled=$disabled submits $submitted with the form', ({ disabled, submitted }) => {
		const { container } = render(FormDatePicker, { props: { disabled } });

		expect(new FormData(queryForm(container)).get('start')).toBe(submitted);
	});

	it.each([
		{ empty: true, valid: false },
		{ empty: false, valid: true }
	])('a required picker with empty=$empty leaves the form valid=$valid', ({ empty, valid }) => {
		const { container } = render(FormDatePicker, { props: { empty, required: true } });

		expect(queryForm(container).checkValidity()).toBe(valid);
	});

	it.each([
		{ required: true, expected: ['true', 'true', 'true'] },
		{ required: false, expected: [null, null, null] }
	])(
		'required=$required sets aria-required on the segments to $expected',
		({ required, expected }) => {
			const { container } = render(BoundDatePicker, { props: { required } });

			expect(readSegmentAttributes(container, 'aria-required')).toEqual(expected);
		}
	);

	it('two-way: clicking a day writes it to the owner and closes the calendar', async () => {
		const { container } = render(BoundDatePicker);

		await userEvent.click(queryButton(container));
		await userEvent.click(await waitForDay('2026-03-15'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-15'));
		await vi.waitFor(() => expect(queryCalendar(), 'calendar closed').toBeNull());
		expect(querySegment(container, 'day').getAttribute('aria-valuenow')).toBe('15');
	});

	it('two-way: arrowing the calendar grid and pressing Enter selects the focused day', async () => {
		const { container } = render(BoundDatePicker);
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');
		await vi.waitFor(async () =>
			expect(document.activeElement).toBe(await waitForDay('2026-03-10'))
		);

		await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-18'));
	});

	it('two-way: typing into the day segment writes the date', async () => {
		const { container } = render(BoundDatePicker);
		querySegment(container, 'day').focus();

		await userEvent.keyboard('24');

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-24'));
	});

	it('two-way: ArrowUp on the month segment steps the month', async () => {
		const { container } = render(BoundDatePicker);
		querySegment(container, 'month').focus();

		await userEvent.keyboard('{ArrowUp}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-04-10'));
	});

	it.each([
		{ bound: 'min', props: { min: new CalendarDate(2026, 3, 8) }, day: '2026-03-05' },
		{ bound: 'max', props: { max: new CalendarDate(2026, 3, 25) }, day: '2026-03-28' }
	])('keeps days beyond $bound out of reach', async ({ props, day }) => {
		const { container } = render(BoundDatePicker, { props });
		await userEvent.click(queryButton(container));
		const outOfRange = await waitForDay(day);

		await userEvent.click(outOfRange, { force: true });

		expect(outOfRange.getAttribute('aria-disabled')).toBe('true');
		expect(readOwner(container)).toBe('2026-03-10');
	});

	it('starts undefined without throwing and writes the picked day back', async () => {
		const { container } = render(UndefinedDatePicker);
		expect(readOwner(container)).toBe('undefined');
		const todayIso = today(getLocalTimeZone()).toString();

		await userEvent.click(queryButton(container));
		await userEvent.click(await waitForDay(todayIso));

		await vi.waitFor(() => expect(readOwner(container)).toBe(todayIso));
	});

	it.each([
		{ accept: true, expected: '2026-03-15', shownDay: '15' },
		{ accept: false, expected: '2026-03-10', shownDay: '10' }
	])(
		'controlled: accept=$accept leaves the owner at $expected',
		async ({ accept, expected, shownDay }) => {
			const { container } = render(ControlledDatePicker, { props: { accept } });

			await userEvent.click(queryButton(container));
			await userEvent.click(await waitForDay('2026-03-15'));

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
			expect(querySegment(container, 'day').getAttribute('aria-valuenow')).toBe(shownDay);
		}
	);

	it.each([
		{ accept: true, expected: '2026-03-24', shownDay: '24' },
		{ accept: false, expected: '2026-03-10', shownDay: '10' }
	])(
		'controlled: accept=$accept on a typed day leaves the owner at $expected and the field showing it',
		async ({ accept, expected, shownDay }) => {
			const { container } = render(ControlledDatePicker, { props: { accept } });
			querySegment(container, 'day').focus();

			await userEvent.keyboard('24');

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
			await vi.waitFor(() =>
				expect(querySegment(container, 'day').getAttribute('aria-valuenow')).toBe(shownDay)
			);
		}
	);

	it('controlled: a refused typed date leaves an empty picker showing no date', async () => {
		const { container } = render(ControlledDatePicker, { props: { empty: true } });
		querySegment(container, 'month').focus();

		await userEvent.keyboard('03152');

		await vi.waitFor(() =>
			expect(readShownSegments(container)).toEqual(['Empty', 'Empty', 'Empty'])
		);

		expect(readOwner(container)).toBe('undefined');
	});

	it.each([
		{ locale: undefined, expected: ['Last month', 'Next month'] },
		{ locale: 'de-DE', expected: ['Letzten Monat', 'Nächsten Monat'] }
	])('names the month buttons in the $locale locale', async ({ locale, expected }) => {
		const { container } = render(BoundDatePicker, { props: { locale } });

		await userEvent.click(queryButton(container));

		await vi.waitFor(() => expect(readMonthButtonNames()).toEqual(expected));
	});

	it.each([
		{ calendarLabel: undefined, expected: 'Choose a date March 2026' },
		{ calendarLabel: 'Choose a start date', expected: 'Choose a start date March 2026' }
	])(
		'names the calendar $expected when its aria-label is $calendarLabel',
		async ({ calendarLabel, expected }) => {
			const { container } = render(BoundDatePicker, { props: { calendarLabel } });

			await userEvent.click(queryButton(container));

			await vi.waitFor(() =>
				expect(document.querySelector('[role="application"]')?.getAttribute('aria-label')).toBe(
					expected
				)
			);
		}
	);

	it('names the panel after the calendar', async () => {
		const { container } = render(BoundDatePicker, {
			props: { calendarLabel: 'Choose a start date' }
		});

		await userEvent.click(queryButton(container));

		await vi.waitFor(() =>
			expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
				'Choose a start date'
			)
		);
	});

	it('replaces the month button chevrons with the chevron snippets', async () => {
		const { container } = render(BoundDatePicker, { props: { chevrons: true } });

		await userEvent.click(queryButton(container));

		await vi.waitFor(() =>
			expect(
				[queryMonthButton('Last month'), queryMonthButton('Next month')].map(
					(button) => button?.innerHTML
				)
			).toEqual([
				expect.stringContaining('data-testid="previous-chevron"'),
				expect.stringContaining('data-testid="next-chevron"')
			])
		);

		expect(document.querySelector('[role="dialog"] button svg')).toBeNull();
	});

	it('moves the calendar a month with the next and previous month buttons', async () => {
		const { container } = render(BoundDatePicker);
		await userEvent.click(queryButton(container));
		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date March 2026'));

		await userEvent.click(queryMonthButton('Next month')!);
		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date April 2026'));
		await userEvent.click(queryMonthButton('Last month')!);
		await userEvent.click(queryMonthButton('Last month')!);

		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date February 2026'));
	});

	it('returns focus to the trigger when Escape closes the calendar', async () => {
		const { container } = render(BoundDatePicker);
		queryButton(container).focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(async () =>
			expect(document.activeElement).toBe(await waitForDay('2026-03-10'))
		);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryButton(container)));
	});

	it('emphasizes today in bold', async () => {
		const { container } = render(UndefinedDatePicker);

		await userEvent.click(queryButton(container));
		const todayCell = await waitForDay(today(getLocalTimeZone()).toString());

		expect(getComputedStyle(todayCell).fontWeight).toBe('600');
	});

	it('paints today in the heading color, not the link color', async () => {
		const { container } = render(UndefinedDatePicker);

		await userEvent.click(queryButton(container));
		const todayCell = await waitForDay(today(getLocalTimeZone()).toString());

		expect(readTextColor(todayCell)).toBe(resolveUtilityColor('text-heading', 'color'));
		expect(readTextColor(todayCell)).not.toBe(resolveUtilityColor('text-link', 'color'));
	});

	it('is danger and aria-invalid when a typed date falls before min', async () => {
		const { container } = render(BoundDatePicker, {
			props: { min: new CalendarDate(2026, 3, 8) }
		});

		querySegment(container, 'day').focus();

		await userEvent.keyboard('05');

		await vi.waitFor(() => expect(queryGroup(container).getAttribute('aria-invalid')).toBe('true'));
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('darkens the frame while the calendar is open and restores it on close', async () => {
		const { container } = render(BoundDatePicker);
		await userEvent.unhover(queryGroup(container));
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(queryCalendar(), 'calendar open').toBeTruthy());
		const openBorder = readBorderColor(queryGroup(container));
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(queryCalendar(), 'calendar closed').toBeNull());

		expect(openBorder, 'open').toBe(resolveUtilityColor('border-gray-9', 'borderTopColor'));
		expect(readBorderColor(queryGroup(container)), 'closed').toBe(
			resolveUtilityColor('border-light', 'borderTopColor')
		);
	});

	it('keeps the danger frame while the calendar is open in the error state', async () => {
		const { container } = render(BoundDatePicker, { props: { state: 'error' } });
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(queryCalendar(), 'calendar open').toBeTruthy());
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('is danger and aria-invalid in the error state', () => {
		const { container } = render(BoundDatePicker, { props: { state: 'error' } });

		expect(queryGroup(container).getAttribute('aria-invalid')).toBe('true');
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('sets aria-invalid on every segment in the error state', () => {
		const { container } = render(BoundDatePicker, { props: { state: 'error' } });

		expect(readSegmentAttributes(container, 'aria-invalid')).toEqual(['true', 'true', 'true']);
	});

	it('keeps its own data-state over one passed to the field', () => {
		const { container } = render(BoundDatePicker, {
			props: { fieldProps: { 'data-state': 'stale' } }
		});

		expect(queryGroup(container).getAttribute('data-state')).toBe('closed');
	});

	it.each([
		{ readonly: true, frame: 'bg-gray-1', triggerDisabled: true },
		{ readonly: false, frame: 'bg-white', triggerDisabled: false }
	])(
		'readonly=$readonly paints the $frame frame and sets the trigger disabled to $triggerDisabled',
		({ readonly, frame, triggerDisabled }) => {
			const { container } = render(BoundDatePicker, { props: { readonly } });

			expect(readBackgroundColor(queryGroup(container))).toBe(
				resolveUtilityColor(frame, 'backgroundColor')
			);

			expect(queryButton(container).disabled, 'trigger disabled').toBe(triggerDisabled);
		}
	);

	it('disables the segments and the trigger when disabled', () => {
		const { container } = render(BoundDatePicker, { props: { disabled: true } });

		expect(queryButton(container).disabled, 'trigger disabled').toBe(true);
		expect(querySegment(container, 'day').getAttribute('aria-disabled')).toBe('true');
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-transparent', 'borderTopColor')
		);
	});

	it('names the trigger from its aria-label', () => {
		const { container } = render(BoundDatePicker, {
			props: { triggerProps: { 'aria-label': 'Pick a start date' } }
		});

		expect(queryButton(container).getAttribute('aria-label')).toBe('Pick a start date');
	});

	it.each([
		{ triggerProps: {}, disabled: true },
		{ triggerProps: { disabled: false }, disabled: false }
	])(
		'a readonly picker with trigger props $triggerProps sets the trigger disabled to $disabled',
		({ triggerProps, disabled }) => {
			const { container } = render(BoundDatePicker, { props: { readonly: true, triggerProps } });

			expect(queryButton(container).disabled).toBe(disabled);
		}
	);

	it.each([
		{
			contentProps: { 'aria-label': 'Reporting period' },
			label: 'Reporting period',
			labelledBy: null
		},
		{
			contentProps: { 'aria-labelledby': 'period-heading' },
			label: null,
			labelledBy: 'period-heading'
		}
	])(
		'names the panel with $contentProps instead of the default name',
		async ({ contentProps, label, labelledBy }) => {
			const { container } = render(BoundDatePicker, { props: { contentProps } });

			await userEvent.click(queryButton(container));

			await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
			const panel = document.querySelector('[role="dialog"]')!;
			expect(panel.getAttribute('aria-label')).toBe(label);
			expect(panel.getAttribute('aria-labelledby')).toBe(labelledBy);
		}
	);

	it('fills only the focused segment', async () => {
		const { container } = render(BoundDatePicker);
		const day = querySegment(container, 'day');
		const month = querySegment(container, 'month');
		const unfocusedFill = readBackgroundColor(day);

		month.focus();

		await vi.waitFor(() =>
			expect(readBackgroundColor(month)).toBe(resolveUtilityColor('bg-medium', 'backgroundColor'))
		);

		expect(readBackgroundColor(day), 'unfocused segment').toBe(unfocusedFill);
		expect(unfocusedFill).not.toBe(resolveUtilityColor('bg-medium', 'backgroundColor'));
	});
});
