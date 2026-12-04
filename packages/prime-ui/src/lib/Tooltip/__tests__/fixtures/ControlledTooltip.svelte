<script lang="ts">
	import { mdiContentCopy } from '@mdi/js';

	import Icon from '../../../Icon/Icon.svelte';
	import { Tooltip } from '../../tooltip.ts';

	interface Props {
		accept?: boolean;
	}

	const { accept = false }: Props = $props();

	let open = $state(false);
</script>

<div style="padding: 120px 160px">
	<Tooltip
		bind:open={
			() => open,
			(next) => {
				if (accept) open = next;
			}
		}
		openDelay={0}
	>
		<Tooltip.Trigger>
			<button aria-label="Copy" class="icon-button" type="button">
				<Icon icon={mdiContentCopy} />
			</button>
		</Tooltip.Trigger>
		<Tooltip.Content>Copy to clipboard</Tooltip.Content>
	</Tooltip>
</div>
<span data-testid="owner">{open}</span>
