import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';

import { resolveUtilityColor } from '../../../../test/computed-style.ts';
import { readOwner } from '../../../../test/readouts.ts';
import BoundTabs from './fixtures/BoundTabs.svelte';
import ClosableTabs from './fixtures/ClosableTabs.svelte';
import ControlledTabs from './fixtures/ControlledTabs.svelte';
import LabelledActionTab from './fixtures/LabelledActionTab.svelte';
import RebuiltTabs from './fixtures/RebuiltTabs.svelte';
import SingleTab from './fixtures/SingleTab.svelte';
import UndefinedTabs from './fixtures/UndefinedTabs.svelte';

function queryTablist(container: Element) {
	return container.querySelector<HTMLElement>('[role="tablist"]');
}

function queryTabs(container: Element) {
	return [...container.querySelectorAll<HTMLElement>('[role="tab"]')];
}

function queryTab(container: Element, label: string) {
	return queryTabs(container).find((item) => item.textContent?.includes(label))!;
}

function queryTabLabel(container: Element, label: string) {
	return queryTab(container, label).querySelector('span')!;
}

function readLabels(container: Element) {
	return queryTabs(container).map((item) => item.textContent?.trim());
}

function queryPanels(container: Element) {
	return [...container.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
}

function readVisiblePanels(container: Element) {
	return queryPanels(container)
		.filter((panel) => panel.checkVisibility())
		.map((panel) => panel.textContent?.trim());
}

function readSelectedLabels(container: Element) {
	return queryTabs(container)
		.filter((item) => item.getAttribute('aria-selected') === 'true')
		.map((item) => item.textContent?.trim());
}

function readWrites(container: Element) {
	return container.querySelector('[data-testid="writes"]')?.textContent;
}

function buildSections(...ids: string[]) {
	return ids.map((id) => ({ id, label: id[0]!.toUpperCase() + id.slice(1) }));
}

function queryNamedButton(container: Element, name: string) {
	return [...container.querySelectorAll('button')].find(
		(item) => item.textContent?.trim() === name
	)!;
}

function queryTabCloseButton(container: Element, label: string) {
	return queryTab(container, label).querySelector<HTMLButtonElement>('[data-tab-close]')!;
}

async function closeByPointer(container: Element, label: string) {
	await userEvent.hover(queryTab(container, label));
	await userEvent.click(queryTabCloseButton(container, label));
}

function queryStatus(container: Element, label: string) {
	return document.getElementById(
		queryTab(container, label).getAttribute('aria-describedby') ?? ''
	)!;
}

function readVisibility(element: Element) {
	return getComputedStyle(element).visibility;
}

function moveOffStrip(container: Element) {
	return userEvent.hover(queryNamedButton(container, 'Select last'));
}

function readOrder(container: Element) {
	return container.querySelector('[data-testid="order"]')?.textContent;
}

function readAnnouncement(container: Element) {
	return container.querySelector('[role="status"]')?.textContent;
}

function readBorderBottomColor(element: Element) {
	return getComputedStyle(element).borderBottomColor;
}

describe('Tabs', () => {
	it('renders a labeled tablist with a tab and a panel per trigger, the first selected', () => {
		const { container } = render(BoundTabs, { props: { label: 'Package details' } });

		expect(queryTablist(container)?.getAttribute('aria-label')).toBe('Package details');
		expect(readLabels(container)).toEqual(['Overview', 'Usage', 'API']);
		expect(queryTabs(container).map((item) => item.getAttribute('aria-selected'))).toEqual([
			'true',
			'false',
			'false'
		]);

		expect(queryPanels(container)).toHaveLength(3);
		expect(readVisiblePanels(container)).toEqual(['Overview panel']);
	});

	it('renders each tab without the button-only type attribute', () => {
		const { container } = render(BoundTabs);

		expect(
			queryTabs(container).map((item) => item.getAttribute('type')),
			'a role="tab" div carries no type'
		).toEqual([null, null, null]);
	});

	it('wears the shared focus ring on each tab', async () => {
		const { container } = render(BoundTabs);
		const first = queryTabs(container)[0]!;
		first.focus();
		await userEvent.keyboard('{ArrowRight}');
		const focused = queryTabs(container).find((item) => item === document.activeElement)!;

		expect(getComputedStyle(focused).outlineStyle, 'the focused tab draws an outline').toBe(
			'solid'
		);

		expect(getComputedStyle(focused).outlineWidth).toBe('2px');
	});

	it('draws the shared focus ring on the panel reached by keyboard', async () => {
		const { container } = render(BoundTabs);
		queryTab(container, 'Overview').focus();

		await userEvent.keyboard('{Tab}');

		const focused = queryPanels(container).find((panel) => panel === document.activeElement);
		expect(focused, 'Tab from the selected tab focuses the visible panel').toBeDefined();
		expect(getComputedStyle(focused!).outlineStyle, 'the focused panel draws an outline').toBe(
			'solid'
		);

		expect(getComputedStyle(focused!).outlineWidth).toBe('2px');
	});

	it('underlines the selected tab in a dark border and sets its text semibold', () => {
		const { container } = render(BoundTabs);
		const selected = queryTab(container, 'Overview');
		const idle = queryTab(container, 'Usage');

		expect(readBorderBottomColor(selected)).toBe(
			resolveUtilityColor('border-gray-9', 'borderTopColor')
		);

		expect(readBorderBottomColor(idle)).toBe(
			resolveUtilityColor('border-transparent', 'borderTopColor')
		);

		expect(getComputedStyle(selected).fontWeight).toBe('600');
		expect(getComputedStyle(idle).fontWeight).toBe('400');
	});

	it('two-way: clicking a tab selects it, shows its panel, and writes it to the owner', async () => {
		const { container } = render(BoundTabs);

		await userEvent.click(queryTab(container, 'Usage'));

		expect(readSelectedLabels(container)).toEqual(['Usage']);
		expect(readVisiblePanels(container)).toEqual(['Usage panel']);
		expect(readOwner(container)).toBe('usage');
	});

	it('two-way: setting the owner selects that tab', async () => {
		const { container } = render(BoundTabs);

		await userEvent.click(queryNamedButton(container, 'Select Usage'));

		expect(readSelectedLabels(container)).toEqual(['Usage']);
		expect(readVisiblePanels(container)).toEqual(['Usage panel']);
	});

	it('two-way: selects the first tab while the owner state stays undefined', () => {
		const { container } = render(UndefinedTabs);

		expect(readSelectedLabels(container)).toEqual(['Overview']);
		expect(readVisiblePanels(container)).toEqual(['Overview panel']);
		expect(readOwner(container)).toBe('undefined');
	});

	it('two-way: writes a clicked tab to owner state that started undefined', async () => {
		const { container } = render(UndefinedTabs);

		await userEvent.click(queryTab(container, 'Usage'));

		expect(readOwner(container)).toBe('usage');
	});

	it.each([
		{ accept: true, selected: 'Usage', panel: 'Usage panel', written: 'usage' },
		{ accept: false, selected: 'Overview', panel: 'Overview panel', written: 'overview' }
	])(
		'controlled: a function-binding setter that accepts is $accept selects $selected',
		async ({ accept, selected, panel, written }) => {
			const { container } = render(ControlledTabs, { props: { accept } });

			await userEvent.click(queryTab(container, 'Usage'));

			expect(readSelectedLabels(container)).toEqual([selected]);
			expect(readVisiblePanels(container)).toEqual([panel]);
			expect(readOwner(container)).toBe(written);
		}
	);

	it('falls back to the first tab when the selected tab is removed', async () => {
		const { container } = render(BoundTabs);
		await userEvent.click(queryTab(container, 'Usage'));
		expect(readSelectedLabels(container), 'Usage is selected before its removal').toEqual([
			'Usage'
		]);

		await userEvent.click(queryNamedButton(container, 'Remove Usage'));

		expect(readLabels(container)).toEqual(['Overview', 'API']);
		expect(readSelectedLabels(container)).toEqual(['Overview']);
		expect(readVisiblePanels(container)).toEqual(['Overview panel']);
	});

	it('falls back to the leftmost tab, not the first mounted, when the selected tab is removed', async () => {
		const { container } = render(BoundTabs);
		await userEvent.click(queryTab(container, 'API'));
		await userEvent.click(queryNamedButton(container, 'Add Intro'));
		expect(readLabels(container), 'Intro mounts last but sits first').toEqual([
			'Intro',
			'Overview',
			'Usage',
			'API'
		]);

		await userEvent.click(queryNamedButton(container, 'Remove API'));

		expect(readSelectedLabels(container)).toEqual(['Intro']);
		expect(readVisiblePanels(container)).toEqual(['Intro panel']);
	});

	it('selects the first tab when the bound value never named a tab, and leaves the owner value', () => {
		const { container } = render(BoundTabs, { props: { initial: 'missing' } });

		expect(readSelectedLabels(container)).toEqual(['Overview']);
		expect(readVisiblePanels(container)).toEqual(['Overview panel']);
		expect(readOwner(container)).toBe('missing');
	});

	it('leaves the owner value as it was when the selected tab is removed', async () => {
		const { container } = render(BoundTabs);
		await userEvent.click(queryTab(container, 'Usage'));

		await userEvent.click(queryNamedButton(container, 'Remove Usage'));

		expect(readOwner(container)).toBe('usage');
	});

	it('keeps the selection when an unselected tab is removed', async () => {
		const { container } = render(BoundTabs);
		await userEvent.click(queryTab(container, 'Usage'));

		await userEvent.click(queryNamedButton(container, 'Remove API'));

		expect(readLabels(container)).toEqual(['Overview', 'Usage']);
		expect(readSelectedLabels(container)).toEqual(['Usage']);
		expect(readVisiblePanels(container)).toEqual(['Usage panel']);
	});

	it('keeps the selection when the tab list is rebuilt from fresh objects with the same ids', async () => {
		const ids = ['details', 'appearance', 'pov'];
		const { container, rerender } = render(RebuiltTabs, {
			props: { tabs: buildSections(...ids), initial: 'appearance' }
		});

		await rerender({ tabs: buildSections(...ids) });
		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		await rerender({ tabs: buildSections(...ids) });
		await tick();

		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		expect(readVisiblePanels(container)).toEqual(['Appearance panel']);
		expect(readOwner(container)).toBe('appearance');
		expect(readWrites(container), 'the bound value is never written').toBe('0');
	});

	it('keeps the selection when a rebuilt list adds and removes other tabs', async () => {
		const { container, rerender } = render(RebuiltTabs, {
			props: { tabs: buildSections('details', 'appearance', 'pov'), initial: 'appearance' }
		});

		await rerender({ tabs: buildSections('intro', 'details', 'appearance', 'pov') });
		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		await rerender({ tabs: buildSections('intro', 'appearance', 'pov') });
		await tick();

		expect(readLabels(container)).toEqual(['Intro', 'Appearance', 'Pov']);
		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		expect(readVisiblePanels(container)).toEqual(['Appearance panel']);
		expect(readWrites(container)).toBe('0');
	});

	it('keeps the selection when every tab remounts with the same ids', async () => {
		const ids = ['details', 'appearance', 'pov'];
		const { container, rerender } = render(RebuiltTabs, {
			props: { tabs: buildSections(...ids), initial: 'appearance', remount: true }
		});

		await rerender({ tabs: buildSections(...ids) });
		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		await tick();

		expect(readSelectedLabels(container)).toEqual(['Appearance']);
		expect(readVisiblePanels(container)).toEqual(['Appearance panel']);
		expect(readWrites(container)).toBe('0');
	});

	it('falls back to the leftmost tab when a rebuilt list drops the selected tab', async () => {
		const { container, rerender } = render(RebuiltTabs, {
			props: { tabs: buildSections('details', 'appearance', 'pov'), initial: 'appearance' }
		});

		await rerender({ tabs: buildSections('details', 'pov') });
		await tick();

		expect(readSelectedLabels(container)).toEqual(['Details']);
		expect(readVisiblePanels(container)).toEqual(['Details panel']);
		expect(readOwner(container), 'the fallback is computed, not written').toBe('appearance');
	});

	it('renders the panel of a single tab whose list is hidden', () => {
		const { container } = render(SingleTab);

		expect(queryTablist(container)).toBeNull();
		expect(readVisiblePanels(container)).toEqual(['Overview panel']);
	});

	it.each([
		{ from: 'Overview', key: '{ArrowRight}', to: 'Usage' },
		{ from: 'Usage', key: '{ArrowLeft}', to: 'Overview' },
		{ from: 'Usage', key: '{Home}', to: 'Overview' },
		{ from: 'Usage', key: '{End}', to: 'API' }
	])('$key from $from moves focus to $to and selects it', async ({ from, key, to }) => {
		const { container } = render(BoundTabs);
		await userEvent.click(queryTab(container, from));

		await userEvent.keyboard(key);

		expect(document.activeElement).toBe(queryTab(container, to));
		expect(readSelectedLabels(container)).toEqual([to]);
		expect(readVisiblePanels(container)).toEqual([`${to} panel`]);
	});

	it('skips a disabled tab with the arrow keys', async () => {
		const { container } = render(BoundTabs, { props: { disabled: 'usage' } });
		await userEvent.click(queryTab(container, 'Overview'));

		await userEvent.keyboard('{ArrowRight}');

		expect(document.activeElement).toBe(queryTab(container, 'API'));
		expect(readSelectedLabels(container)).toEqual(['API']);
	});

	it('does not select a disabled tab when it is clicked', async () => {
		const { container } = render(BoundTabs, { props: { disabled: 'usage' } });

		queryTab(container, 'Usage').click();
		await tick();

		expect(readSelectedLabels(container)).toEqual(['Overview']);
		expect(readOwner(container)).toBe('overview');
	});

	it('paints a disabled tab in the disabled text color with a not-allowed cursor', () => {
		const { container } = render(BoundTabs, { props: { disabled: 'usage' } });

		const style = getComputedStyle(queryTab(container, 'Usage'));

		expect(style.color).toBe(resolveUtilityColor('text-disabled-dark', 'color'));
		expect(style.cursor).toBe('not-allowed');
	});

	it('closable: closing an unselected tab removes it and keeps the selection', async () => {
		const { container } = render(ClosableTabs);
		await userEvent.click(queryTabLabel(container, 'API'));

		await closeByPointer(container, 'Usage');

		expect(readLabels(container)).toEqual(['Overview', 'API']);
		expect(readSelectedLabels(container)).toEqual(['API']);
		expect(readOwner(container)).toBe('api');
	});

	it('closable: the tab is named by its label alone', async () => {
		render(ClosableTabs);

		await expect.element(page.getByRole('tab', { name: 'Overview', exact: true })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Close Overview' })).toBeVisible();
	});

	it('closable: an aria-label on the tab keeps its name', async () => {
		render(LabelledActionTab);

		await expect.element(page.getByRole('tab', { name: 'Custom name', exact: true })).toBeVisible();
	});

	it('closable: a consumer aria-labelledby names the tab', async () => {
		render(LabelledActionTab, { props: { isLabelledByOutside: true } });

		await expect
			.element(page.getByRole('tab', { name: 'Outside name', exact: true }))
			.toBeVisible();
	});

	describe('closable', () => {
		const KEYSHORTCUTS = 'Delete Alt+Shift+ArrowLeft Alt+Shift+ArrowRight';

		it('shows the selected tab close button and hides the others in a space they keep', async () => {
			const { container } = render(ClosableTabs);
			await moveOffStrip(container);
			const selected = queryTabCloseButton(container, 'Overview');
			const idle = queryTabCloseButton(container, 'Usage');

			expect([readVisibility(selected), readVisibility(idle)]).toEqual(['visible', 'hidden']);
			expect(idle.getBoundingClientRect().width).toBe(selected.getBoundingClientRect().width);
			expect(idle.getBoundingClientRect().width).toBeGreaterThan(0);
		});

		it('shows an unselected tab close button while the tab is hovered', async () => {
			const { container } = render(ClosableTabs);

			await userEvent.hover(queryTab(container, 'Usage'));

			expect(readVisibility(queryTabCloseButton(container, 'Usage'))).toBe('visible');
		});

		it('keeps every close button out of the Tab order', async () => {
			const { container } = render(ClosableTabs);
			await userEvent.click(queryTabLabel(container, 'Overview'));

			await userEvent.keyboard('{Tab}');

			expect(
				[...container.querySelectorAll<HTMLButtonElement>('[data-tab-close]')].map(
					(close) => close.tabIndex
				)
			).toEqual([-1, -1, -1]);

			expect(
				queryPanels(container).find((panel) => panel === document.activeElement)
			).toBeDefined();
		});

		it('keeps a consumer action in the Tab order', async () => {
			const { container } = render(ClosableTabs, { props: { hasMenu: true } });
			await userEvent.click(queryTabLabel(container, 'Overview'));

			await userEvent.keyboard('{Tab}');

			expect(document.activeElement?.getAttribute('aria-label')).toBe('Options for Overview');
		});

		it('fills an unselected tab close space with its status until the tab is hovered', async () => {
			const { container } = render(ClosableTabs, { props: { statusTab: 'usage' } });
			await moveOffStrip(container);
			expect(
				[
					readVisibility(queryStatus(container, 'Usage')),
					readVisibility(queryTabCloseButton(container, 'Usage'))
				],
				'[status, close] before the hover'
			).toEqual(['visible', 'hidden']);

			await userEvent.hover(queryTab(container, 'Usage'));

			expect(
				[
					readVisibility(queryStatus(container, 'Usage')),
					readVisibility(queryTabCloseButton(container, 'Usage'))
				],
				'[status, close] on hover'
			).toEqual(['hidden', 'visible']);
		});

		it('hides the selected tab status behind its close button', () => {
			const { container } = render(ClosableTabs, { props: { statusTab: 'overview' } });

			expect(readVisibility(queryStatus(container, 'Overview'))).toBe('hidden');
			expect(readVisibility(queryTabCloseButton(container, 'Overview'))).toBe('visible');
		});

		it('describes a tab by its status', async () => {
			render(ClosableTabs, { props: { statusTab: 'usage' } });

			await expect
				.element(page.getByRole('tab', { name: 'Usage', exact: true }))
				.toHaveAccessibleDescription('Unsaved');
		});

		it('Delete closes the focused tab, focuses the tab selected in its place, and announces', async () => {
			const { container } = render(ClosableTabs);
			await userEvent.click(queryTabLabel(container, 'Usage'));

			await userEvent.keyboard('{Delete}');

			expect(readOrder(container)).toBe('overview,api');
			expect(readLabels(container)).toEqual(['Overview', 'API']);
			expect(readSelectedLabels(container)).toEqual(['Overview']);
			await expect.poll(() => document.activeElement).toBe(queryTab(container, 'Overview'));
			await expect.poll(() => readAnnouncement(container)).toBe('Usage closed.');
		});

		it('Delete closes nothing on a list that is not closable', async () => {
			const { container } = render(BoundTabs);
			await userEvent.click(queryTab(container, 'Usage'));

			await userEvent.keyboard('{Delete}');

			expect(readLabels(container)).toEqual(['Overview', 'Usage', 'API']);
		});

		it('keeps the tab when a function binding refuses the close', async () => {
			const { container } = render(ClosableTabs, { props: { isRefusing: true } });
			await userEvent.click(queryTabLabel(container, 'Usage'));

			await userEvent.keyboard('{Delete}');
			await tick();

			expect(readLabels(container)).toEqual(['Overview', 'Usage', 'API']);
			expect(document.activeElement).toBe(queryTab(container, 'Usage'));
			expect(readAnnouncement(container)).toBe('');
		});

		it('gives a disabled tab no close button and ignores Delete on it', async () => {
			const { container } = render(ClosableTabs, { props: { disabledTab: 'usage' } });
			queryTab(container, 'Usage').focus();

			await userEvent.keyboard('{Delete}');

			expect(queryTabCloseButton(container, 'Usage')).toBeNull();
			expect(readLabels(container)).toEqual(['Overview', 'Usage', 'API']);
		});

		it.each([
			{ reorderable: false, shortcuts: ['Delete', null, 'Delete'] },
			{ reorderable: true, shortcuts: [KEYSHORTCUTS, null, KEYSHORTCUTS] }
		])(
			'lists Delete in aria-keyshortcuts with reorderable $reorderable',
			({ reorderable, shortcuts }) => {
				const { container } = render(ClosableTabs, {
					props: { reorderable, disabledTab: 'usage' }
				});

				expect(queryTabs(container).map((item) => item.getAttribute('aria-keyshortcuts'))).toEqual(
					shortcuts
				);
			}
		);
	});

	describe('file variant', () => {
		const transparent = resolveUtilityColor('border-transparent', 'borderTopColor');
		const overflowingStrip = { variant: 'file' as const, extraTabCount: 12, width: '240px' };
		const subpixelTolerance = 1;
		const widthOfW40 = '160px';

		it.each([
			{ variant: 'file' as const, selectedBorder: transparent },
			{
				variant: 'underline' as const,
				selectedBorder: resolveUtilityColor('border-gray-9', 'borderTopColor')
			}
		])(
			'$variant: the selected tab paints its bottom border $selectedBorder',
			({ variant, selectedBorder }) => {
				const { container } = render(ClosableTabs, { props: { variant } });

				expect(readBorderBottomColor(queryTab(container, 'Overview'))).toBe(selectedBorder);
				expect(readBorderBottomColor(queryTab(container, 'Usage'))).not.toBe(selectedBorder);
			}
		);

		it('closing a tab from its close button does not select it', async () => {
			const { container } = render(ClosableTabs, { props: { variant: 'file' } });

			await closeByPointer(container, 'Usage');

			expect(readLabels(container)).toEqual(['Overview', 'API']);
			expect(readSelectedLabels(container)).toEqual(['Overview']);
		});

		it('keeps more tabs than fit on one scrolling row', () => {
			const { container } = render(ClosableTabs, {
				props: overflowingStrip
			});

			const list = queryTablist(container)!;

			expect(new Set(queryTabs(container).map((item) => item.offsetTop)).size).toBe(1);
			expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
		});

		it('scrolls an off-screen tab into the list when it is selected by binding', async () => {
			const { container } = render(ClosableTabs, {
				props: overflowingStrip
			});

			const list = queryTablist(container)!;
			expect(list.scrollLeft, 'the strip starts unscrolled').toBe(0);

			await userEvent.click(queryNamedButton(container, 'Select last'));

			const selected = queryTabs(container).find(
				(item) => item.getAttribute('aria-selected') === 'true'
			)!;

			expect(list.scrollLeft).toBeGreaterThan(0);
			expect(selected.getBoundingClientRect().right).toBeLessThanOrEqual(
				list.getBoundingClientRect().right + subpixelTolerance
			);

			expect(selected.getBoundingClientRect().left).toBeGreaterThanOrEqual(
				list.getBoundingClientRect().left - subpixelTolerance
			);
		});

		it('lets a consumer class set the trigger width', () => {
			const { container } = render(ClosableTabs, {
				props: { variant: 'file', triggerClass: 'w-40' }
			});

			expect(queryTabs(container).map((item) => getComputedStyle(item).width)).toEqual([
				widthOfW40,
				widthOfW40,
				widthOfW40
			]);
		});

		it('draws an inset outline on a tab focused by keyboard', async () => {
			const { container } = render(ClosableTabs, { props: { variant: 'file' } });
			await userEvent.click(queryTab(container, 'Overview'));

			await userEvent.keyboard('{ArrowRight}');

			const style = getComputedStyle(queryTab(container, 'Usage'));
			expect(document.activeElement).toBe(queryTab(container, 'Usage'));
			expect(style.outlineWidth).toBe('2px');
			expect(style.outlineOffset).toBe('-2px');
		});
	});
});
