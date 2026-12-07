import { Annotation } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

// Marks a doc change that came from `value` or `original`, so it is never written back to `value`.
export const outsideWrite = Annotation.define<boolean>();

export function replaceDoc(view: EditorView, text: string) {
	if (view.state.doc.toString() === text) return;
	view.dispatch({
		changes: { from: 0, to: view.state.doc.length, insert: text },
		annotations: outsideWrite.of(true)
	});
}
