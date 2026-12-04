<script lang="ts">
	import { Menu } from '../../menu.ts';

	let log = $state<string[]>([]);

	function createRecorder(name: string) {
		return () => {
			log.push(name);
		};
	}
</script>

<Menu>
	<Menu.Trigger class="button">Open</Menu.Trigger>
	<Menu.Content aria-label="Actions">
		<Menu.Group>
			<Menu.GroupHeading>File</Menu.GroupHeading>
			<Menu.Item onclick={createRecorder('New')}>New</Menu.Item>
			<Menu.Item onclick={createRecorder('Open')}>Open</Menu.Item>
		</Menu.Group>
		<Menu.Separator />
		<Menu.Sub>
			<Menu.SubTrigger>Export</Menu.SubTrigger>
			<Menu.SubContent>
				<Menu.Item onclick={createRecorder('PDF')}>PDF</Menu.Item>
				<Menu.Item onclick={createRecorder('PNG')}>PNG</Menu.Item>
				<Menu.Item onclick={createRecorder('Markdown')}>Markdown</Menu.Item>
			</Menu.SubContent>
		</Menu.Sub>
	</Menu.Content>
</Menu>
<span data-testid="log">{log.join(',')}</span>
