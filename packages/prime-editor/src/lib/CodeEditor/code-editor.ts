// Unchanged lines kept visible around each change, and the shortest run worth folding.
export const COLLAPSED_CONTEXT = { margin: 3, minSize: 4 };

/** A grammar `CodeEditor` highlights and indents the document with. */
export type CodeEditorLanguage = 'go' | 'javascript' | 'json' | 'python' | 'sql' | 'typescript';

/**
 * The diff view's layout. `unified` interleaves the deleted and inserted lines in one editor,
 * `split` puts `original` beside `value`.
 */
export type CodeEditorDiff = 'unified' | 'split';

export type AccessibleName = { 'aria-label': string } | { 'aria-labelledby': string };
