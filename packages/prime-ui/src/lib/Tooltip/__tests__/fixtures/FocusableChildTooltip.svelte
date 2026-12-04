<script lang="ts">
	import { Tooltip } from '../../tooltip.ts';

	interface Props {
		child: 'select' | 'textarea' | 'summary' | 'contenteditable';
	}

	const { child }: Props = $props();
</script>

<div style="padding: 120px 160px">
	<Tooltip openDelay={0}>
		<Tooltip.Trigger>
			{#if child === 'select'}
				<select aria-label="Unit" data-testid="control">
					<option>mm</option>
					<option>in</option>
				</select>
			{:else if child === 'textarea'}
				<textarea aria-label="Notes" data-testid="control"></textarea>
			{:else if child === 'summary'}
				<details>
					<summary data-testid="control">Advanced</summary>
					<p>More settings</p>
				</details>
			{:else}
				<div aria-label="Notes" contenteditable="true" role="textbox" data-testid="control"></div>
			{/if}
		</Tooltip.Trigger>
		<Tooltip.Content>Saved with the machine</Tooltip.Content>
	</Tooltip>
</div>
