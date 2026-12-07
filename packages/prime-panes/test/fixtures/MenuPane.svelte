<script lang="ts">
	import { Panes } from '../../src/lib/Panes/panes.ts';

	interface Props {
		label: string;
	}

	const { label }: Props = $props();

	let isOpen = $state(false);
</script>

<Panes.DragTrigger>
	<header
		class="absolute top-0 left-0 z-10 flex items-center gap-1 bg-light p-1"
		data-header={label}
	>
		<span>{label}</span>
		<button
			aria-label="Menu for {label}"
			type="button"
			aria-expanded={isOpen}
			onclick={() => (isOpen = !isOpen)}
		>
			...
		</button>
		{#if isOpen}
			<div aria-label="Actions for {label}" role="menu">
				<Panes.MoveTrigger aria-label="Move {label}" onclick={() => (isOpen = false)}>
					{#snippet child({ props })}
						<div aria-label="Move {label}" tabindex="-1" role="menuitem" {...props}>Move</div>
					{/snippet}
				</Panes.MoveTrigger>
			</div>
		{/if}
	</header>
</Panes.DragTrigger>
