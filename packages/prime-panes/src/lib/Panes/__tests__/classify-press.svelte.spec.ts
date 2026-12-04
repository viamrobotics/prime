import { afterEach, describe, expect, it } from 'vitest';

import { classifyPress, claimPresses, markAsGrip } from '../classify-press.ts';
import { ignoreDrag } from '../ignore-drag.ts';

import type { PressKind } from '../classify-press.ts';

const mounted: HTMLElement[] = [];

function buildElement<TTag extends keyof HTMLElementTagNameMap>(
	tag: TTag,
	parent?: Element
): HTMLElementTagNameMap[TTag] {
	const element = document.createElement(tag);
	(parent ?? document.body).append(element);
	if (!parent) mounted.push(element);
	return element;
}

function press(target: Element, boundary: Element): PressKind {
	let kind: PressKind | undefined;
	boundary.addEventListener('pointerdown', (event) => (kind = classifyPress(event, boundary)), {
		once: true
	});
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
	if (kind === undefined) throw new Error('press did not reach the boundary');
	return kind;
}

afterEach(() => {
	for (const element of mounted.splice(0)) element.remove();
});

describe('classifyPress', () => {
	it('holds a press on a button', () => {
		const boundary = buildElement('div');

		expect(press(buildElement('button', boundary), boundary)).toBe('held');
	});

	it.each(['a', 'select'] as const)('holds a press on a %s', (tag) => {
		const boundary = buildElement('div');

		expect(press(buildElement(tag, boundary), boundary)).toBe('held');
	});

	it('holds a press on a role=button element', () => {
		const boundary = buildElement('div');
		const control = buildElement('div', boundary);
		control.setAttribute('role', 'button');

		expect(press(control, boundary)).toBe('held');
	});

	it('holds a press on content inside a button', () => {
		const boundary = buildElement('div');
		const label = buildElement('span', buildElement('button', boundary));

		expect(press(label, boundary)).toBe('held');
	});

	it('drags a press on plain content immediately', () => {
		const boundary = buildElement('div');

		expect(press(buildElement('div', boundary), boundary)).toBe('immediate');
	});

	it('drags a press on the boundary itself immediately', () => {
		const boundary = buildElement('div');

		expect(press(boundary, boundary)).toBe('immediate');
	});

	it('drags a press on a tab button immediately', () => {
		const boundary = buildElement('div');
		const tab = buildElement('button', boundary);
		tab.dataset.tabPaneId = 'cam-a';

		expect(press(tab, boundary)).toBe('immediate');
	});

	it.each(['input', 'textarea'] as const)('ignores a press on a %s', (tag) => {
		const boundary = buildElement('div');

		expect(press(buildElement(tag, boundary), boundary)).toBe('ignored');
	});

	it('ignores a press on a contenteditable element', () => {
		const boundary = buildElement('div');
		const editable = buildElement('div', boundary);
		editable.setAttribute('contenteditable', '');

		expect(press(editable, boundary)).toBe('ignored');
	});

	it('ignores a press inside a claimPresses element', () => {
		const boundary = buildElement('div');
		const claiming = buildElement('div', boundary);
		claimPresses(claiming);

		expect(press(buildElement('button', claiming), boundary)).toBe('ignored');
	});

	it('ignores a press inside ignoreDrag content', () => {
		const boundary = buildElement('div');
		const ignoring = buildElement('div', boundary);
		ignoreDrag(ignoring);

		expect(press(buildElement('span', ignoring), boundary)).toBe('ignored');
	});

	it('classifies a press as a grip when it lands on a marked element', () => {
		const boundary = buildElement('div');
		const grip = buildElement('button', boundary);
		markAsGrip(grip);

		expect(press(grip, boundary)).toBe('grip');
	});

	it('classifies a press inside a grip as a grip', () => {
		const boundary = buildElement('div');
		const grip = buildElement('button', boundary);
		markAsGrip(grip);

		expect(press(buildElement('span', grip), boundary)).toBe('grip');
	});

	it('stops classifying as a grip once the mark is removed', () => {
		const boundary = buildElement('div');
		const grip = buildElement('button', boundary);
		markAsGrip(grip)();

		expect(press(grip, boundary)).toBe('held');
	});

	it('ignores a text field inside a grip', () => {
		const boundary = buildElement('div');
		const grip = buildElement('div', boundary);
		markAsGrip(grip);

		expect(press(buildElement('input', grip), boundary)).toBe('ignored');
	});

	it('stops ignoring presses once the claimPresses element is detached', () => {
		const boundary = buildElement('div');
		const claiming = buildElement('div', boundary);
		claimPresses(claiming)?.();

		expect(press(buildElement('button', claiming), boundary)).toBe('held');
	});

	it('stops ignoring presses once the ignoreDrag element is detached', () => {
		const boundary = buildElement('div');
		const ignoring = buildElement('div', boundary);
		ignoreDrag(ignoring)?.();

		expect(press(buildElement('span', ignoring), boundary)).toBe('immediate');
	});

	it('ignores a text field before a grip mark is considered', () => {
		const boundary = buildElement('div');
		const field = buildElement('input', boundary);
		markAsGrip(field);

		expect(press(field, boundary)).toBe('ignored');
	});

	it('does not let elements outside the boundary change the kind', () => {
		const outer = buildElement('button');
		const boundary = buildElement('div', outer);

		expect(press(buildElement('div', boundary), boundary)).toBe('immediate');
	});
});
