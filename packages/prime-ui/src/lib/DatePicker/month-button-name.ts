const DEFAULT_LOCALE = 'en-US';

/** The capitalized relative name of the previous or next month, such as "Last month" in `en-US`, the default locale. */
export function formatMonthButtonName(step: -1 | 1, locale: string | undefined): string {
	const resolvedLocale = locale ?? DEFAULT_LOCALE;
	const name = new Intl.RelativeTimeFormat(resolvedLocale, { numeric: 'auto' }).format(
		step,
		'month'
	);

	return name.charAt(0).toLocaleUpperCase(resolvedLocale) + name.slice(1);
}
