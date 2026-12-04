/** The grammars `CodeSnippet` can highlight. */
export const CODE_SNIPPET_LANGUAGES = [
	'bash',
	'dart',
	'go',
	'javascript',
	'json',
	'python',
	'rust',
	'typescript'
] as const;

/** A grammar name `CodeSnippet` accepts for `language`. */
export type CodeSnippetLanguage = (typeof CODE_SNIPPET_LANGUAGES)[number];
