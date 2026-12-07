import type { Extension } from '@codemirror/state';

import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';

export type Editability = 'editable' | 'readonly' | 'disabled';

export function resolveEditability(isDisabled: boolean, isReadonly: boolean): Editability {
	if (isDisabled) return 'disabled';
	return isReadonly ? 'readonly' : 'editable';
}

export function buildEditabilityExtension(editability: Editability): Extension {
	const isEditable = editability === 'editable';
	return [
		EditorState.readOnly.of(!isEditable),
		EditorView.editable.of(isEditable),
		editability === 'disabled' ? EditorView.contentAttributes.of({ 'aria-disabled': 'true' }) : [],
		// A non-editable content element drops out of the tab order. Keep it focusable.
		editability === 'readonly' ? EditorView.contentAttributes.of({ tabindex: '0' }) : []
	];
}
