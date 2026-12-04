<script lang="ts">
	import { mdiPencil } from '@mdi/js';

	import Icon from '../../../Icon/Icon.svelte';
	import { Menu } from '../../menu.ts';

	let open = $state(false);
	let log = $state<string[]>([]);

	function createRecorder(name: string) {
		return () => {
			log.push(name);
		};
	}
</script>

<Menu bind:open>
	<Menu.Trigger class="button">Open</Menu.Trigger>
	<Menu.Content aria-label="Actions">
		<Menu.Item onclick={createRecorder('New')}>New</Menu.Item>
		<Menu.Item onclick={createRecorder('Open')}>Open</Menu.Item>
		<Menu.Item onclick={createRecorder('Rename')}>
			<Icon icon={mdiPencil} size="sm" />
			Rename
		</Menu.Item>
		<Menu.Item disabled onclick={createRecorder('Share')}>Share</Menu.Item>
		<Menu.Item variant="danger" onclick={createRecorder('Delete')}>Delete</Menu.Item>
	</Menu.Content>
</Menu>
<span data-testid="owner">{open}</span>
<span data-testid="log">{log.join(',')}</span>
<button type="button">Outside</button>
