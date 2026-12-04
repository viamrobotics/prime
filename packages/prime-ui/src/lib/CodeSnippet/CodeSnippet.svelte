<!--
@component
A read-only block of highlighted code with a copy button.

```svelte
<CodeSnippet language="json" code={'{ "enabled": true }'} />
```
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	import type { CodeSnippetLanguage } from './language.ts';

	import Icon from '../Icon/Icon.svelte';
	import { COPIED_MS, COPY_STATES } from './code-snippet.ts';
	import { highlight } from './highlight.ts';

	interface Props extends HTMLAttributes<HTMLElement> {
		/** The code to render, verbatim. */
		code: string;
		/** The grammar `code` is highlighted with. */
		language: CodeSnippetLanguage;
		/**
		 * Wraps long lines instead of scrolling them horizontally.
		 * @default false
		 */
		wrapLines?: boolean;
		/** A caption rendered beneath the code. */
		caption?: Snippet;
	}

	const {
		code,
		language,
		wrapLines = false,
		caption,
		class: className,
		...restProps
	}: Props = $props();

	const captionId = $props.id();

	let copyState = $state<keyof typeof COPY_STATES>('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let pre = $state<HTMLPreElement>();
	let isOverflowing = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(code);
			copyState = 'copied';
		} catch {
			copyState = 'failed';
		}

		clearTimeout(timer);
		timer = setTimeout(() => {
			copyState = 'idle';
		}, COPIED_MS);
	}

	$effect(() => () => clearTimeout(timer));

	const html = $derived(highlight(code, language));

	$effect(() => {
		// Reads `html` so a new highlight re-measures the overflow.
		void html;
		if (!pre || wrapLines) return;
		const element = pre;
		function measure() {
			isOverflowing = element.scrollWidth > element.clientWidth;
		}

		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	});

	const scrollRegion = $derived(
		isOverflowing && !wrapLines
			? {
					role: 'region',
					tabindex: 0,
					'aria-labelledby': caption ? captionId : undefined,
					'aria-label': caption ? undefined : 'Code'
				}
			: {}
	);
</script>

<!-- eslint-disable svelte/no-at-html-tags -- prism escapes <, >, and & in its output -->
<figure class={className} {...restProps}>
	<div class="relative">
		<pre
			bind:this={pre}
			{...scrollRegion}
			class={[
				'code-snippet bg-light p-2 text-code',
				wrapLines ? 'whitespace-pre-wrap' : 'overflow-x-auto whitespace-pre',
				scrollRegion.tabindex === 0 && 'focus-ring'
			]}><code>{@html html}</code></pre>
		<button
			aria-label={COPY_STATES[copyState].label}
			class="absolute top-1 right-1 icon-button"
			type="button"
			onclick={copy}
		>
			<Icon icon={COPY_STATES[copyState].icon} />
		</button>
		<span class="sr-only" role="status">{COPY_STATES[copyState].status}</span>
	</div>
	{#if caption}
		<figcaption id={captionId}>{@render caption()}</figcaption>
	{/if}
</figure>

<style>
	.code-snippet
		:global(
			:is(
				.token.comment,
				.token.prolog,
				.token.doctype,
				.token.cdata,
				.token.shebang,
				.token.hashbang
			)
		) {
		color: var(--color-code-comment);
	}
	.code-snippet :global(:is(.token.keyword, .token.atrule, .token.important)) {
		color: var(--color-code-keyword);
	}
	.code-snippet
		:global(
			:is(
				.token.builtin,
				.token.class-name,
				.token.type-definition,
				.token.generic,
				.token.namespace,
				.token.lifetime-annotation
			)
		) {
		color: var(--color-code-type);
	}
	.code-snippet
		:global(
			:is(
				.token.function,
				.token.function-name,
				.token.function-definition,
				.token.macro,
				.token.decorator,
				.token.annotation
			)
		) {
		color: var(--color-code-function);
	}
	.code-snippet
		:global(
			:is(
				.token.string,
				.token.char,
				.token.template-string,
				.token.triple-quoted-string,
				.token.string-literal,
				.token.attr-value,
				.token.regex,
				.token.url
			)
		) {
		color: var(--color-code-string);
	}
	.code-snippet :global(:is(.token.number, .token.constant, .token.symbol)) {
		color: var(--color-code-number);
	}
	.code-snippet :global(.token.boolean) {
		color: var(--color-code-boolean);
	}
	.code-snippet :global(.token.null) {
		color: var(--color-code-null);
	}
	.code-snippet :global(:is(.token.property, .token.attr-name, .token.tag, .token.selector)) {
		color: var(--color-code-property-keys);
	}
</style>
