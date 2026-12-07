<script lang="ts">
	import { untrack, type ComponentProps } from 'svelte';

	import { provideKeybindings, type KeybindingsContext } from '../../index.ts';
	import HotkeyChild from './HotkeyChild.svelte';

	interface Props extends ComponentProps<typeof HotkeyChild> {
		showChild?: boolean;
		onprovide?: (keybindings: KeybindingsContext) => void;
	}

	const { showChild = true, onprovide, ...hotkey }: Props = $props();

	const keybindings = provideKeybindings();
	untrack(() => onprovide?.(keybindings));
</script>

<input aria-label="field" />
<output>{keybindings.bindings.map((binding) => binding.id).join(',')}</output>
{#if showChild}
	<HotkeyChild {...hotkey} />
{/if}
