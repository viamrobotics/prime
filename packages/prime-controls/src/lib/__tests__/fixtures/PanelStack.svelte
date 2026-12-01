<script lang="ts">
	import Folder from '../../Folder/Folder.svelte';
	import NumberField from '../../NumberField/NumberField.svelte';
	import Panel from '../../Panel/Panel.svelte';
	import TextField from '../../TextField/TextField.svelte';

	let rpm = $state(10);
	let note = $state('');
	let gain = $state(1);
	let offset = $state(0);
</script>

<Panel title="Motor" class="w-100">
	<NumberField label="RPM" bind:value={rpm} />
	<TextField label="A longer label" bind:value={note} />
	<Folder title="Tuning">
		<NumberField label="Gain" bind:value={gain} />
		<NumberField label="Zero offset" bind:value={offset} />
	</Folder>
</Panel>
