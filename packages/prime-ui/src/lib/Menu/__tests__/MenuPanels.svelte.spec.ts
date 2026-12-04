import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';

import { resolveUtilityColor, resolveUtilityShape } from '../../../../test/computed-style.ts';
import { queryMenus } from '../../../../test/locators.ts';
import BasicContextMenu from './fixtures/BasicContextMenu.svelte';
import BasicMenu from './fixtures/BasicMenu.svelte';
import BasicMenubar from './fixtures/BasicMenubar.svelte';
import StructuredMenu from './fixtures/StructuredMenu.svelte';

function queryLabeledButton(container: Element, label: string) {
	return [...container.querySelectorAll('button')].find(
		(button) => button.textContent?.trim() === label
	)!;
}

function waitForControlledPanel(trigger: Element) {
	return vi.waitFor(() => {
		const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
		expect(panel?.getAttribute('role')).toBe('menu');
		return panel!;
	});
}

async function openMenu() {
	const { container } = render(BasicMenu);
	const trigger = queryLabeledButton(container, 'Open');
	await userEvent.click(trigger);
	return waitForControlledPanel(trigger);
}

async function openSubmenu() {
	const { container } = render(StructuredMenu);
	await userEvent.click(queryLabeledButton(container, 'Open'));
	const subTrigger = await vi.waitFor(
		() => document.querySelector<HTMLElement>('[aria-haspopup="menu"]:not(button)')!
	);

	await userEvent.click(subTrigger);
	return waitForControlledPanel(subTrigger);
}

async function openContextMenu() {
	const { container } = render(BasicContextMenu);
	const area = container.querySelector('[data-testid="area"]')!;
	area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
	return vi.waitFor(() => {
		expect(queryMenus()).toHaveLength(1);
		return queryMenus()[0]!;
	});
}

async function openMenubarMenu() {
	const { container } = render(BasicMenubar);
	const trigger = queryLabeledButton(container, 'Edit');
	await userEvent.click(trigger);
	return waitForControlledPanel(trigger);
}

function readFrame(panel: Element) {
	const style = getComputedStyle(panel);
	return {
		backgroundColor: style.backgroundColor,
		borderTopColor: style.borderTopColor,
		borderTopLeftRadius: style.borderTopLeftRadius,
		borderTopWidth: style.borderTopWidth,
		boxShadow: style.boxShadow
	};
}

function resolvePopoverFrame() {
	return {
		backgroundColor: resolveUtilityColor('bg-white', 'backgroundColor'),
		borderTopColor: resolveUtilityColor('border-light', 'borderTopColor'),
		borderTopLeftRadius: resolveUtilityShape('rounded-sm', 'borderTopLeftRadius'),
		borderTopWidth: '1px',
		boxShadow: resolveUtilityShape('shadow-popover', 'boxShadow')
	};
}

afterEach(async () => {
	if (queryMenus().length > 0) await userEvent.keyboard('{Escape}');
	await vi.waitFor(() => expect(queryMenus()).toHaveLength(0));
});

describe('Menu panels', () => {
	it.each([
		{ part: 'Menu.Content', open: openMenu },
		{ part: 'Menu.SubContent', open: openSubmenu },
		{ part: 'ContextMenu.Content', open: openContextMenu },
		{ part: 'Menubar.Content', open: openMenubarMenu }
	])('$part paints the popover frame with the popover shadow', async ({ open }) => {
		const panel = await open();

		expect(readFrame(panel)).toStrictEqual(resolvePopoverFrame());
	});
});
