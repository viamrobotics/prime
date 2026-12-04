import { mdiAlert, mdiAlertCircle, mdiInformation } from '@mdi/js';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { resolveUtilityColor, readTextColor } from '../../../../test/computed-style.ts';
import { readIconPath } from '../../../../test/readouts.ts';
import StateIcon from '../StateIcon.svelte';
import StateIconField from './fixtures/StateIconField.svelte';

describe('Field.StateIcon', () => {
	it.each([
		{ state: 'info', icon: mdiInformation, color: 'text-info-dark' },
		{ state: 'warn', icon: mdiAlert, color: 'text-warning-dark' },
		{ state: 'error', icon: mdiAlertCircle, color: 'text-danger-dark' }
	] as const)('shows the $state icon in $color for a $state field', ({ state, icon, color }) => {
		const { container } = render(StateIconField, { props: { state } });

		expect(readIconPath(container)).toBe(icon);
		expect(readTextColor(container.querySelector('svg')!)).toBe(
			resolveUtilityColor(color, 'color')
		);
	});

	it('renders nothing for the none state', () => {
		const { container } = render(StateIconField, { props: { state: 'none' } });

		expect(container.querySelector('svg')).toBeNull();
	});

	it('keeps the state color when a class resizes it', () => {
		const { container } = render(StateIconField, {
			props: { state: 'error', iconClass: 'size-6' }
		});

		const svg = container.querySelector('svg')!;

		expect(getComputedStyle(svg).width).toBe('24px');
		expect(readTextColor(svg)).toBe(resolveUtilityColor('text-danger-dark', 'color'));
	});

	it('uses its own state when standalone', () => {
		const { container } = render(StateIcon, { props: { state: 'warn' } });

		expect(readIconPath(container)).toBe(mdiAlert);
	});
});
