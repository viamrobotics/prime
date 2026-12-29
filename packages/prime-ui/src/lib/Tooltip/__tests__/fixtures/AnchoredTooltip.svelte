<script lang="ts">
	import { Tooltip } from '../../tooltip.ts';

	interface Props {
		isAnchored: boolean;
	}

	const { isAnchored }: Props = $props();

	let field = $state<HTMLInputElement>();
</script>

<div style="padding: 120px 160px">
	<Tooltip openDelay={0}>
		<Tooltip.Trigger class="inline-flex" data-testid="trigger">
			<label for="anchored-field" style="width: 200px">Name</label>
			<input bind:this={field} id="anchored-field" style="width: 100px" />
		</Tooltip.Trigger>
		<Tooltip.Content anchor={isAnchored ? field : undefined} side="bottom">
			Enter a name
		</Tooltip.Content>
	</Tooltip>
</div>
