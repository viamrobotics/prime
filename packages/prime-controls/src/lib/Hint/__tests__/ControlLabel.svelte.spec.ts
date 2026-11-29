import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';

import '../../../../test/tailwind.css';
import LabelledControls from './fixtures/LabelledControls.svelte';

const LABELS = ['Text', 'File', 'Number', 'Point', 'Slider', 'Toggle', 'Select', 'Multi'];

function textColorOf(className: string) {
	const probe = document.createElement('span');
	probe.className = className;
	document.body.append(probe);
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

const labelColor = (container: Element, text: string) => {
	const label = [...container.querySelectorAll('label, span.control-label')].find(
		(candidate) => candidate.textContent?.trim() === text
	)!;
	return getComputedStyle(label).color;
};

describe('control labels', () => {
	it.each(LABELS)('keeps the %s label at the subtle color in an enabled control', (text) => {
		const { container } = render(LabelledControls);

		expect(labelColor(container, text)).toBe(textColorOf('text-subtle-1'));
	});

	it.each(LABELS)('dims the %s label when its control is disabled', (text) => {
		const { container } = render(LabelledControls, { props: { disabled: true } });

		expect(labelColor(container, text)).toBe(textColorOf('text-disabled-dark'));
	});

	it.each(LABELS)('dims the %s label inside a disabled fieldset', (text) => {
		const { container } = render(LabelledControls, { props: { inFieldset: true } });

		expect(labelColor(container, text)).toBe(textColorOf('text-disabled-dark'));
	});
});
