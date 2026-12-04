<script lang="ts">
	import { Menubar } from '../../menubar.ts';

	let log = $state<string[]>([]);
	let showGrid = $state(false);

	function createRecorder(name: string) {
		return () => {
			log.push(name);
		};
	}
</script>

<Menubar aria-label="Application">
	<Menubar.Menu>
		<Menubar.Trigger>File</Menubar.Trigger>
		<Menubar.Content aria-label="File">
			<Menubar.Item onclick={createRecorder('New')}>
				New
				<Menubar.Shortcut>⌘N</Menubar.Shortcut>
			</Menubar.Item>
			<Menubar.Item onclick={createRecorder('Open')}>Open</Menubar.Item>
			<Menubar.Separator />
			<Menubar.Sub>
				<Menubar.SubTrigger>Export</Menubar.SubTrigger>
				<Menubar.SubContent>
					<Menubar.Item onclick={createRecorder('PDF')}>PDF</Menubar.Item>
					<Menubar.Item onclick={createRecorder('PNG')}>PNG</Menubar.Item>
				</Menubar.SubContent>
			</Menubar.Sub>
		</Menubar.Content>
	</Menubar.Menu>
	<Menubar.Menu>
		<Menubar.Trigger>Edit</Menubar.Trigger>
		<Menubar.Content aria-label="Edit">
			<Menubar.Item onclick={createRecorder('Undo')}>Undo</Menubar.Item>
			<Menubar.Item onclick={createRecorder('Redo')}>Redo</Menubar.Item>
		</Menubar.Content>
	</Menubar.Menu>
	<Menubar.Menu>
		<Menubar.Trigger>View</Menubar.Trigger>
		<Menubar.Content aria-label="View">
			<Menubar.CheckboxItem bind:checked={showGrid}>Grid</Menubar.CheckboxItem>
			<Menubar.Item onclick={createRecorder('Zoom')}>Zoom</Menubar.Item>
		</Menubar.Content>
	</Menubar.Menu>
</Menubar>
<span data-testid="log">{log.join(',')}</span>
<span data-testid="grid">{showGrid}</span>
<input aria-label="Outside" />
