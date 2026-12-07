<script lang="ts">
	import { ContextMenu } from '../../context-menu.ts';
</script>

<ContextMenu>
	<ContextMenu.Trigger>
		<div style="width: 200px; height: 200px; margin: 100px" data-testid="area">Area</div>
	</ContextMenu.Trigger>
	<ContextMenu.Content>
		<ContextMenu.Item>Copy</ContextMenu.Item>
	</ContextMenu.Content>
</ContextMenu>
