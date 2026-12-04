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
import BoundDateRangePicker from './fixtures/BoundDateRangePicker.svelte';
import ControlledDateRangePicker from './fixtures/ControlledDateRangePicker.svelte';
import FormDateRangePicker from './fixtures/FormDateRangePicker.svelte';
import UndefinedDateRangePicker from './fixtures/UndefinedDateRangePicker.svelte';

type RangeEnd = 'start' | 'end';

function querySegment(container: Element, end: RangeEnd, part: string) {
	return container
		.querySelectorAll('[role="presentation"]')
		[end === 'start' ? 0 : 1].querySelector<HTMLElement>(`[data-segment="${part}"]`)!;
}

function readShownDays(container: Element) {
	return (['start', 'end'] as const).map((end) =>
		querySegment(container, end, 'day').getAttribute('aria-valuetext')
	);
}

function readOwnerOpen(container: Element) {
	return container.querySelector('[data-testid="open"]')?.textContent;
}

function readStartSegmentParts(container: Element) {
	return [
		...container
			.querySelectorAll('[role="presentation"]')[0]
			.querySelectorAll('[role="spinbutton"]')
	].map((part) => part.getAttribute('data-segment'));
}

function queryMonthButton(name: string) {
	return document.querySelector<HTMLElement>(`[role="dialog"] button[aria-label="${name}"]`);
}

function readMonthButtonNames() {
	return [...document.querySelectorAll('[role="dialog"] button')].map((button) =>
		button.getAttribute('aria-label')
	);
}

function readCalendarName() {
	return document.querySelector('[role="application"]')?.getAttribute('aria-label');
}

function readSegmentAttributes(container: Element, attribute: string) {
	return [...container.querySelectorAll('[role="spinbutton"]')].map((part) =>
		part.getAttribute(attribute)
	);
}

async function openCalendar(container: Element) {
	await userEvent.click(queryButton(container));
	await vi.waitFor(() => expect(queryCalendar(), 'calendar open').toBeTruthy());
}

afterEach(async () => {
	if (queryCalendar()) await userEvent.keyboard('{Escape}');
});

describe('DateRangePicker', () => {
	it('closes the calendar when Escape is pressed', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(queryCalendar(), 'calendar closed').toBeNull());
	});

	it('shows both ends of the bound range in the segments', () => {
		const { container } = render(BoundDateRangePicker);

		expect(
			(['start', 'end'] as const).flatMap((end) =>
				['month', 'day', 'year'].map((part) =>
					querySegment(container, end, part).getAttribute('aria-valuenow')
				)
			)
		).toEqual(['3', '10', '2026', '3', '20', '2026']);
	});

	it('draws one input frame around both ends', () => {
		const { container } = render(BoundDateRangePicker);

		expect(container.querySelectorAll('[role="group"]').length, 'one group').toBe(1);
		expect(queryGroup(container).classList.contains('input'), 'input class').toBe(true);
		expect(queryGroup(container).classList.contains('date-field'), 'frame ring').toBe(true);
		expect(queryGroup(container).querySelectorAll('[data-segment="day"]').length).toBe(2);
	});

	it('separates the ends with a dash hidden from assistive technology', () => {
		const { container } = render(BoundDateRangePicker);
		const dash = queryGroup(container).querySelector(':scope > [aria-hidden="true"]');

		expect(dash?.textContent).toBe('–');
	});

	it('names the trigger, the panel, and the calendar by default', async () => {
		const { container } = render(BoundDateRangePicker);

		await openCalendar(container);

		await vi.waitFor(() =>
			expect([
				queryButton(container).getAttribute('aria-label'),
				document.querySelector('[role="dialog"]')?.getAttribute('aria-label'),
				document.querySelector('[role="application"]')?.getAttribute('aria-label')
			]).toEqual(['Open calendar', 'Choose a date range', 'Choose a date range March 2026'])
		);
	});

	it.each([
		{ locale: undefined, expected: ['Last month', 'Next month'] },
		{ locale: 'de-DE', expected: ['Letzten Monat', 'Nächsten Monat'] }
	])('names the month buttons in the $locale locale', async ({ locale, expected }) => {
		const { container } = render(BoundDateRangePicker, { props: { locale } });

		await openCalendar(container);

		await vi.waitFor(() => expect(readMonthButtonNames()).toEqual(expected));
	});

	it('moves the calendar a month with the next and previous month buttons', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);
		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date range March 2026'));

		await userEvent.click(queryMonthButton('Next month')!);
		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date range April 2026'));
		await userEvent.click(queryMonthButton('Last month')!);
		await userEvent.click(queryMonthButton('Last month')!);

		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a date range February 2026'));
	});

	it('names the calendar from its aria-label followed by the month', async () => {
		const { container } = render(BoundDateRangePicker, {
			props: { calendarLabel: 'Choose a reporting period' }
		});

		await openCalendar(container);

		await vi.waitFor(() => expect(readCalendarName()).toBe('Choose a reporting period March 2026'));
	});

	it('names the panel after the calendar', async () => {
		const { container } = render(BoundDateRangePicker, {
			props: { calendarLabel: 'Choose a reporting period' }
		});

		await openCalendar(container);

		await vi.waitFor(() =>
			expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe(
				'Choose a reporting period'
			)
		);
	});

	it('replaces the month button chevrons with the chevron snippets', async () => {
		const { container } = render(BoundDateRangePicker, { props: { chevrons: true } });

		await openCalendar(container);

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

	it('returns focus to the trigger when Escape closes the calendar', async () => {
		const { container } = render(BoundDateRangePicker);
		queryButton(container).focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(async () =>
			expect(document.activeElement).toBe(await waitForDay('2026-03-10'))
		);

		await userEvent.keyboard('{Escape}');

		await vi.waitFor(() => expect(document.activeElement).toBe(queryButton(container)));
	});

	it('emphasizes today in bold and the heading color', async () => {
		const { container } = render(UndefinedDateRangePicker);

		await openCalendar(container);
		const todayCell = await waitForDay(today(getLocalTimeZone()).toString());

		expect(getComputedStyle(todayCell).fontWeight, 'weight').toBe('600');
		expect(readTextColor(todayCell), 'color').toBe(resolveUtilityColor('text-heading', 'color'));
	});

	it('writes the opened calendar to the bound open', async () => {
		const { container } = render(BoundDateRangePicker);

		await userEvent.click(queryButton(container));

		await vi.waitFor(() => expect(readOwnerOpen(container)).toBe('true'));
	});

	it('orders the segments for the locale', () => {
		const { container } = render(BoundDateRangePicker, { props: { locale: 'de-DE' } });

		expect(readStartSegmentParts(container)).toEqual(['day', 'month', 'year']);
	});

	it('writes undefined once both ends are cleared', async () => {
		const { container } = render(BoundDateRangePicker);
		querySegment(container, 'start', 'month').focus();
		await userEvent.keyboard('{Backspace}');
		querySegment(container, 'end', 'month').focus();

		await userEvent.keyboard('{Backspace}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('undefined'));
	});

	it('two-way: clicking a start and an end day writes the range and closes the calendar', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);

		await userEvent.click(await waitForDay('2026-03-05'));
		await userEvent.click(await waitForDay('2026-03-08'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-05 2026-03-08'));
		await vi.waitFor(() => expect(queryCalendar(), 'calendar closed').toBeNull());
		expect(readShownDays(container)).toEqual(['5', '8']);
	});

	it('two-way: arrowing the grid and pressing Enter on each end writes the range', async () => {
		const { container } = render(BoundDateRangePicker);
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');
		await vi.waitFor(async () =>
			expect(document.activeElement).toBe(await waitForDay('2026-03-10'))
		);

		await userEvent.keyboard('{Enter}{ArrowRight}{ArrowDown}{Enter}');

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-10 2026-03-18'));
		expect(readShownDays(container)).toEqual(['10', '18']);
	});

	it('orders the range when the end is clicked before the start', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);

		await userEvent.click(await waitForDay('2026-03-15'));
		await userEvent.click(await waitForDay('2026-03-12'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-12 2026-03-15'));
	});

	it('binds the start with an undefined end while only the start is picked', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);

		await userEvent.click(await waitForDay('2026-03-15'));

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-15 undefined'));
	});

	it('binds a typed start with an undefined end', async () => {
		const { container } = render(UndefinedDateRangePicker);
		querySegment(container, 'start', 'month').focus();

		await userEvent.keyboard('03152026');

		await vi.waitFor(() => expect(readOwner(container)).toBe('2026-03-15 undefined'));
	});

	it('keeps focus in the start segments until the start date is complete', async () => {
		const { container } = render(UndefinedDateRangePicker);
		querySegment(container, 'start', 'month').focus();

		await userEvent.keyboard('0315202');
		expect(document.activeElement, 'start year still being typed').toBe(
			querySegment(container, 'start', 'year')
		);

		await userEvent.keyboard('6');
		expect(document.activeElement, 'start complete').toBe(querySegment(container, 'end', 'month'));
	});

	it('starts undefined without throwing and writes the picked start back', async () => {
		const { container } = render(UndefinedDateRangePicker);
		expect(readOwner(container)).toBe('undefined');
		const todayIso = today(getLocalTimeZone()).toString();

		await openCalendar(container);
		await userEvent.click(await waitForDay(todayIso));

		await vi.waitFor(() => expect(readOwner(container)).toBe(`${todayIso} undefined`));
	});

	it.each([
		{ accept: true, expected: '2026-03-15 undefined', days: ['15', 'Empty'] },
		{ accept: false, expected: '2026-03-10 2026-03-20', days: ['10', '20'] }
	])(
		'controlled: accept=$accept leaves the owner at $expected and the field showing it',
		async ({ accept, expected, days }) => {
			const { container } = render(ControlledDateRangePicker, { props: { accept } });
			await openCalendar(container);

			await userEvent.click(await waitForDay('2026-03-15'));

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
			await vi.waitFor(() => expect(readShownDays(container)).toEqual(days));
		}
	);

	it.each([
		{ accept: true, expected: '2026-03-24 2026-03-20', days: ['24', '20'] },
		{ accept: false, expected: '2026-03-10 2026-03-20', days: ['10', '20'] }
	])(
		'controlled: accept=$accept on a typed start day leaves the owner at $expected and the field showing it',
		async ({ accept, expected, days }) => {
			const { container } = render(ControlledDateRangePicker, { props: { accept } });
			querySegment(container, 'start', 'day').focus();

			await userEvent.keyboard('24');

			await vi.waitFor(() => expect(readOwner(container)).toBe(expected));
			await vi.waitFor(() => expect(readShownDays(container)).toEqual(days));
		}
	);

	it('fills both ends and shades the days between them', async () => {
		const { container } = render(BoundDateRangePicker);

		await openCalendar(container);

		expect(
			[
				await waitForDay('2026-03-10'),
				await waitForDay('2026-03-15'),
				await waitForDay('2026-03-20'),
				await waitForDay('2026-03-25')
			].map(readBackgroundColor)
		).toEqual([
			resolveUtilityColor('bg-gray-9', 'backgroundColor'),
			resolveUtilityColor('bg-light', 'backgroundColor'),
			resolveUtilityColor('bg-gray-9', 'backgroundColor'),
			'rgba(0, 0, 0, 0)'
		]);
	});

	it('shades the days up to the hovered day while only the start is picked', async () => {
		const { container } = render(BoundDateRangePicker);
		await openCalendar(container);
		await userEvent.click(await waitForDay('2026-03-15'));

		await userEvent.hover(await waitForDay('2026-03-18'));

		await vi.waitFor(async () =>
			expect(readBackgroundColor(await waitForDay('2026-03-17'))).toBe(
				resolveUtilityColor('bg-light', 'backgroundColor')
			)
		);
	});

	it('submits the range as an ISO 8601 interval when given a name', () => {
		const { container } = render(BoundDateRangePicker, { props: { name: 'period' } });

		expect(container.querySelector<HTMLInputElement>('input[name="period"]')?.value).toBe(
			'2026-03-10/2026-03-20'
		);
	});

	it.each([
		{ disabled: false, submitted: '2026-03-10/2026-03-20' },
		{ disabled: true, submitted: null }
	])('disabled=$disabled submits $submitted with the form', ({ disabled, submitted }) => {
		const { container } = render(FormDateRangePicker, { props: { disabled } });

		expect(new FormData(container.querySelector('form')!).get('period')).toBe(submitted);
	});

	it.each([
		{ required: true, expected: 'true' },
		{ required: false, expected: null }
	])(
		'required=$required sets aria-required on every segment to $expected',
		({ required, expected }) => {
			const { container } = render(BoundDateRangePicker, { props: { required } });

			expect(readSegmentAttributes(container, 'aria-required')).toEqual(Array(6).fill(expected));
		}
	);

	it('submits an empty value while only the start is picked', async () => {
		const { container } = render(BoundDateRangePicker, { props: { name: 'period' } });
		await openCalendar(container);

		await userEvent.click(await waitForDay('2026-03-15'));

		await vi.waitFor(() =>
			expect(container.querySelector<HTMLInputElement>('input[name="period"]')?.value).toBe('')
		);
	});

	it.each([
		{ bound: 'min', props: { min: new CalendarDate(2026, 3, 8) }, day: '2026-03-05' },
		{ bound: 'max', props: { max: new CalendarDate(2026, 3, 25) }, day: '2026-03-28' }
	])('keeps days beyond $bound out of reach', async ({ props, day }) => {
		const { container } = render(BoundDateRangePicker, { props });
		await openCalendar(container);
		const outOfRange = await waitForDay(day);

		await userEvent.click(outOfRange, { force: true });

		expect(outOfRange.getAttribute('aria-disabled')).toBe('true');
		expect(readOwner(container)).toBe('2026-03-10 2026-03-20');
	});

	it('is danger and aria-invalid when a typed start falls before min', async () => {
		const { container } = render(BoundDateRangePicker, {
			props: { min: new CalendarDate(2026, 3, 8) }
		});

		querySegment(container, 'start', 'day').focus();

		await userEvent.keyboard('05');

		await vi.waitFor(() => expect(queryGroup(container).getAttribute('aria-invalid')).toBe('true'));
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('is danger and aria-invalid in the error state', () => {
		const { container } = render(BoundDateRangePicker, { props: { state: 'error' } });

		expect(queryGroup(container).getAttribute('aria-invalid')).toBe('true');
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-danger-dark', 'borderTopColor')
		);
	});

	it('sets aria-invalid on every segment in the error state', () => {
		const { container } = render(BoundDateRangePicker, { props: { state: 'error' } });

		expect(readSegmentAttributes(container, 'aria-invalid')).toEqual(Array(6).fill('true'));
	});

	it('keeps its own data-state over one passed to the field', () => {
		const { container } = render(BoundDateRangePicker, {
			props: { fieldProps: { 'data-state': 'stale' } }
		});

		expect(queryGroup(container).getAttribute('data-state')).toBe('closed');
	});

	it('darkens the frame while the calendar is open', async () => {
		const { container } = render(BoundDateRangePicker);
		await userEvent.unhover(queryGroup(container));
		queryButton(container).focus();

		await userEvent.keyboard('{Enter}');

		await vi.waitFor(() => expect(queryCalendar(), 'calendar open').toBeTruthy());
		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-gray-9', 'borderTopColor')
		);
	});

	it.each([
		{ readonly: true, frame: 'bg-gray-1', triggerDisabled: true },
		{ readonly: false, frame: 'bg-white', triggerDisabled: false }
	])(
		'readonly=$readonly paints the $frame frame and sets the trigger disabled to $triggerDisabled',
		({ readonly, frame, triggerDisabled }) => {
			const { container } = render(BoundDateRangePicker, { props: { readonly } });

			expect(readBackgroundColor(queryGroup(container))).toBe(
				resolveUtilityColor(frame, 'backgroundColor')
			);

			expect(queryButton(container).disabled, 'trigger disabled').toBe(triggerDisabled);
		}
	);

	it('disables both ends and the trigger when disabled', () => {
		const { container } = render(BoundDateRangePicker, { props: { disabled: true } });

		expect(queryButton(container).disabled, 'trigger disabled').toBe(true);
		expect(
			[querySegment(container, 'start', 'day'), querySegment(container, 'end', 'day')].map((day) =>
				day.getAttribute('aria-disabled')
			)
		).toEqual(['true', 'true']);

		expect(readBorderColor(queryGroup(container))).toBe(
			resolveUtilityColor('border-transparent', 'borderTopColor')
		);
	});

	it('names the trigger from its aria-label', () => {
		const { container } = render(BoundDateRangePicker, {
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
			const { container } = render(BoundDateRangePicker, {
				props: { readonly: true, triggerProps }
			});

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
			const { container } = render(BoundDateRangePicker, { props: { contentProps } });

			await userEvent.click(queryButton(container));

			await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeTruthy());
			const panel = document.querySelector('[role="dialog"]')!;
			expect(panel.getAttribute('aria-label')).toBe(label);
			expect(panel.getAttribute('aria-labelledby')).toBe(labelledBy);
		}
	);

	it('fills only the focused segment', async () => {
		const { container } = render(BoundDateRangePicker);
		const day = querySegment(container, 'start', 'day');
		const month = querySegment(container, 'start', 'month');
		const unfocusedFill = readBackgroundColor(day);

		month.focus();

		await vi.waitFor(() =>
			expect(readBackgroundColor(month)).toBe(resolveUtilityColor('bg-medium', 'backgroundColor'))
		);

		expect(readBackgroundColor(day), 'unfocused segment').toBe(unfocusedFill);
		expect(unfocusedFill).not.toBe(resolveUtilityColor('bg-medium', 'backgroundColor'));
	});

	it('does not scroll the page when the calendar opens', async () => {
		document.body.style.paddingBlock = '150vh';
		try {
			const { container } = render(BoundDateRangePicker);
			queryButton(container).scrollIntoView({ block: 'center' });
			const scrolledTo = window.scrollY;

			await userEvent.click(queryButton(container));
			const startDay = await waitForDay('2026-03-10');
			await vi.waitFor(() => expect(document.activeElement).toBe(startDay));

			expect(scrolledTo).toBeGreaterThan(0);
			expect(window.scrollY).toBe(scrolledTo);
		} finally {
			document.body.style.paddingBlock = '';
		}
	});
});
