import { render } from 'vitest-browser-svelte';
import { commands, page } from 'vitest/browser';

import type { FloatRect, LayoutNode } from '../src/lib/layout.ts';

import FloatingPanes from './fixtures/FloatingPanes.svelte';
import type { Point } from './input-commands.ts';
import { createFloatLayout, expectFloat, floatIds } from './layouts.ts';
import type { PaneData } from './layouts.ts';

export interface FloatingProps {
	initial?: LayoutNode<PaneData>;
	usesPackageMinSize?: boolean;
	vetoesWrites?: boolean;
	withFields?: boolean;
	floatMinSize?: () => { width: number; height: number };
}

export interface FloatingComponent {
	readLayout: () => never;
	readWrites: () => number;
}

export function renderWindow(rect: FloatRect, props: FloatingProps = {}): FloatingComponent {
	const layout = expectFloat(createFloatLayout());
	const initial = { ...layout, floats: [{ ...layout.floats[0]!, rect }] };
	const screen = render(FloatingPanes, { props: { initial, ...props } });
	return screen.component as unknown as FloatingComponent;
}

export function readStoredRect(component: FloatingComponent): FloatRect {
	return expectFloat(component.readLayout()).floats[0]!.rect;
}

export function rectToStyle(rect: FloatRect): Record<'left' | 'top' | 'width' | 'height', string> {
	return {
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`
	};
}

export function moveInBox(at: Point): Promise<void> {
	return commands.mouseMove(page.getByFloat(floatIds.float).selector, at);
}
