import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../../test/tailwind.css';
import { resolveTextColor } from '../../../../test/computed-style.ts';
import LabelledControls from './fixtures/LabelledControls.svelte';

const labels = ['Text', 'File', 'Number', 'Point', 'Slider', 'Toggle', 'Select', 'Multi'];

function readLabelColor(container: Element, text: string) {
	const label = [...container.querySelectorAll('label, span.control-label')].find(
		(candidate) => candidate.textContent?.trim() === text
	)!;

	return getComputedStyle(label).color;
}

describe('control labels', () => {
	it.each(labels)('keeps the %s label at the subtle color in an enabled control', (text) => {
		const { container } = render(LabelledControls);

		expect(readLabelColor(container, text)).toBe(resolveTextColor('text-subtle-1'));
	});

	it.each(labels)('dims the %s label when its control is disabled', (text) => {
		const { container } = render(LabelledControls, { props: { disabled: true } });

		expect(readLabelColor(container, text)).toBe(resolveTextColor('text-disabled-dark'));
	});

	it.each(labels)('dims the %s label inside a disabled fieldset', (text) => {
		const { container } = render(LabelledControls, { props: { inFieldset: true } });

		expect(readLabelColor(container, text)).toBe(resolveTextColor('text-disabled-dark'));
	});
});
