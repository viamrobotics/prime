<script lang="ts">
	import type { ComponentProps } from 'svelte';

	import { mdiContentCopy } from '@mdi/js';

	import Icon from '../../../Icon/Icon.svelte';
	import { Tooltip } from '../../tooltip.ts';

	type Props = Pick<
		ComponentProps<typeof Tooltip>,
		'closeOnClick' | 'disabled' | 'interactive' | 'openDelay'
	> &
		Pick<ComponentProps<typeof Tooltip.Content>, 'side'>;

	const { closeOnClick, disabled, interactive, openDelay, side }: Props = $props();

	let open = $state(false);
</script>

<div style="padding: 120px 160px">
	<Tooltip bind:open {closeOnClick} {disabled} {interactive} {openDelay}>
		<Tooltip.Trigger>
			<button aria-label="Copy" class="icon-button" type="button">
				<Icon icon={mdiContentCopy} />
			</button>
		</Tooltip.Trigger>
		<Tooltip.Content {side}>Copy to clipboard</Tooltip.Content>
	</Tooltip>
</div>
<span data-testid="owner">{open}</span>
