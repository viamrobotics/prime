import type { Extension } from '@codemirror/state';

import { EditorView } from '@codemirror/view';

export const ORIGINAL_SIDE_SUFFIX = 'original';

const ARIA_PREFIX = 'aria-';
const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby'];

type Attributes = Record<string, unknown>;

export function isAriaAttribute(name: string): boolean {
	return name.startsWith(ARIA_PREFIX);
}

export function buildNameContentAttributes(attributes: Attributes): Extension {
	return buildAriaContentAttributes(attributes, isNameAttribute);
}

export function buildOtherAriaContentAttributes(attributes: Attributes): Extension {
	return buildAriaContentAttributes(attributes, (name) => !isNameAttribute(name));
}

/**
 * Names the original side of a split diff. `aria-labelledby` gains `labelId`, otherwise
 * `aria-label` gains the `, original` suffix.
 */
export function buildOriginalNameContentAttributes(
	attributes: Attributes,
	labelId: string
): Extension {
	return EditorView.contentAttributes.of(buildOriginalNameAttributes(attributes, labelId));
}

function isNameAttribute(name: string): boolean {
	return NAME_ATTRIBUTES.includes(name);
}

function buildAriaContentAttributes(
	attributes: Attributes,
	isIncluded: (name: string) => boolean
): Extension {
	const included = Object.entries(attributes)
		.filter(([name, value]) => isAriaAttribute(name) && isIncluded(name) && value != null)
		.map(([name, value]) => [name, String(value)]);

	return EditorView.contentAttributes.of(Object.fromEntries(included));
}

function buildOriginalNameAttributes(
	attributes: Attributes,
	labelId: string
): Record<string, string> {
	const label = attributes['aria-label'];
	const labelledby = attributes['aria-labelledby'];
	if (labelledby != null) return { 'aria-labelledby': `${labelledby} ${labelId}` };
	if (label != null) return { 'aria-label': `${label}, ${ORIGINAL_SIDE_SUFFIX}` };
	return {};
}
