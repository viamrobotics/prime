import type { ComponentProps } from 'svelte';

import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import {
	readBackgroundColor,
	readBorderColor,
	resolveUtilityColor,
	readTextColor
} from '../../../../test/computed-style.ts';
import { emulateReducedMotion } from '../../../../test/reduced-motion.ts';
import StatusDot from '../StatusDot.svelte';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const DOT_SIZE = '8px';

const BRAILLE_GLYPH = /^"[\u2800-\u28FF]"$/;

function queryDot(container: Element) {
	return container.querySelector<HTMLElement>('[role="img"]')!;
}

function queryGlyph(container: Element) {
	return container.querySelector<HTMLElement>('.progress-dots')!;
}

afterEach(() => emulateReducedMotion('no-preference'));

describe('StatusDot', () => {
	it.each([
		{ state: 'info', fill: 'bg-info-dark' },
		{ state: 'warning', fill: 'bg-warning-bright' },
		{ state: 'success', fill: 'bg-success-bright' },
		{ state: 'danger', fill: 'bg-danger-dark' },
		{ state: 'disabled', fill: 'bg-disabled-dark' }
	] as const)('fills the solid $state dot with its token', ({ state, fill }) => {
		const { container } = render(StatusDot, { props: { state, label: 'Status' } });

		expect(readBackgroundColor(queryDot(container))).toBe(
			resolveUtilityColor(fill, 'backgroundColor')
		);
	});

	it.each([
		{ state: 'warning', ring: 'border-warning-bright' },
		{ state: 'danger', ring: 'border-danger-dark' }
	] as const)('rings the hollow $state dot with no fill', ({ state, ring }) => {
		const { container } = render(StatusDot, {
			props: { state, variant: 'hollow', label: 'Status' }
		});

		expect(readBackgroundColor(queryDot(container))).toBe(TRANSPARENT);
		expect(readBorderColor(queryDot(container))).toBe(resolveUtilityColor(ring, 'borderTopColor'));
	});

	it('fills a dot with no state gray', () => {
		const { container } = render(StatusDot, { props: { label: 'Status' } });

		expect(readBackgroundColor(queryDot(container))).toBe(
			resolveUtilityColor('bg-gray-6', 'backgroundColor')
		);
	});

	it('rings a hollow dot with no state gray and no fill', () => {
		const { container } = render(StatusDot, { props: { variant: 'hollow', label: 'Status' } });

		expect(readBackgroundColor(queryDot(container))).toBe(TRANSPARENT);
		expect(readBorderColor(queryDot(container))).toBe(
			resolveUtilityColor('border-gray-6', 'borderTopColor')
		);
	});

	it('is an image named by label', () => {
		const { container } = render(StatusDot, { props: { state: 'success', label: 'Online' } });

		expect(queryDot(container).getAttribute('aria-label')).toBe('Online');
	});

	it.each([
		{ state: 'info', text: 'text-info-dark' },
		{ state: 'danger', text: 'text-danger-dark' }
	] as const)(
		'shows the $state glyph in its color on the 8px box when working',
		({ state, text }) => {
			const { container } = render(StatusDot, {
				props: { state, working: true, label: 'Syncing' }
			});

			const dotStyle = getComputedStyle(queryDot(container));

			expect(readTextColor(queryGlyph(container))).toBe(resolveUtilityColor(text, 'color'));
			expect(getComputedStyle(queryGlyph(container), '::before').content).toMatch(BRAILLE_GLYPH);
			expect(dotStyle.width).toBe(DOT_SIZE);
			expect(dotStyle.height).toBe(DOT_SIZE);
			expect(readBackgroundColor(queryDot(container))).toBe(TRANSPARENT);
		}
	);

	it('animates the working glyph when motion is allowed', () => {
		const { container } = render(StatusDot, {
			props: { state: 'info', working: true, label: 'Syncing' }
		});

		expect(getComputedStyle(queryGlyph(container), '::before').animationName).toBe('progress-dots');
	});

	it('stops the working glyph under prefers-reduced-motion', async () => {
		await emulateReducedMotion('reduce');

		const { container } = render(StatusDot, {
			props: { state: 'info', working: true, label: 'Syncing' }
		});

		expect(getComputedStyle(queryGlyph(container), '::before').animationName).toBe('none');
	});

	it('renders no glyph when not working', () => {
		const { container } = render(StatusDot, { props: { state: 'info', label: 'Status' } });

		expect(container.querySelector('.progress-dots')).toBeNull();
	});

	it('puts class on the root', () => {
		const { container } = render(StatusDot, {
			props: { state: 'info', label: 'Status', class: 'mine' }
		});

		expect(queryDot(container).classList).toContain('mine');
	});

	it('requires a name by type', () => {
		// @ts-expect-error a StatusDot requires a name
		const unnamed: ComponentProps<typeof StatusDot> = {};
		// @ts-expect-error a StatusDot takes one name, not two
		const twice: ComponentProps<typeof StatusDot> = { label: 'Online', 'aria-label': 'Online' };

		expect([unnamed, twice]).toHaveLength(2);
	});

	it('applies aria-label as the name', () => {
		const { container } = render(StatusDot, { props: { 'aria-label': 'Offline' } });

		expect(queryDot(container).getAttribute('aria-label')).toBe('Offline');
	});

	it('passes aria-labelledby through', () => {
		const { container } = render(StatusDot, { props: { 'aria-labelledby': 'heading' } });

		expect(queryDot(container).getAttribute('aria-labelledby')).toBe('heading');
		expect(queryDot(container).hasAttribute('aria-label')).toBe(false);
	});
});
