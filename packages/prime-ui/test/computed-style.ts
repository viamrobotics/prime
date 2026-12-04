import './tailwind.css';

type ColorProperty = 'backgroundColor' | 'borderTopColor' | 'color';

type ShapeProperty = 'borderTopLeftRadius' | 'boxShadow';

/**
 * Resolves what a Tailwind utility paints, so a spec can compare an element's computed style
 * against the token instead of against a class name. Needs the test stylesheet, imported above.
 */
export function resolveUtilityColor(utility: string, property: ColorProperty): string {
	return readUtilityStyle(`border ${utility}`, property);
}

/** Resolves the shadow or corner radius a Tailwind utility draws, the way `resolveUtilityColor` resolves a color. */
export function resolveUtilityShape(utility: string, property: ShapeProperty): string {
	return readUtilityStyle(utility, property);
}

export function readBorderColor(element: Element): string {
	return getComputedStyle(element).borderTopColor;
}

export function readBackgroundColor(element: Element): string {
	return getComputedStyle(element).backgroundColor;
}

export function readTextColor(element: Element): string {
	return getComputedStyle(element).color;
}

export function readBoxShadow(element: Element): string {
	return getComputedStyle(element).boxShadow;
}

export function resolveBorderColor(utility: string): string {
	return resolveUtilityColor(utility, 'borderTopColor');
}

function readUtilityStyle(className: string, property: ColorProperty | ShapeProperty): string {
	const probe = document.createElement('div');
	probe.className = className;
	document.body.append(probe);
	const value = getComputedStyle(probe)[property];
	probe.remove();
	return value;
}
