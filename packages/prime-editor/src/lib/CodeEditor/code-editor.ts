/** `margin` is the unchanged lines kept visible around each change. `minSize` is the shortest unchanged run that folds. */
export const COLLAPSED_CONTEXT = { margin: 3, minSize: 4 };

/** A grammar `CodeEditor` highlights and indents the document with. */
export type CodeEditorLanguage = 'go' | 'javascript' | 'json' | 'python' | 'sql' | 'typescript';

/**
 * The diff view's layout. `unified` interleaves the deleted and inserted lines in one editor,
 * `split` puts `original` beside `value`.
 */
export type CodeEditorDiff = 'unified' | 'split';

export type AccessibleName = { 'aria-label': string } | { 'aria-labelledby': string };
