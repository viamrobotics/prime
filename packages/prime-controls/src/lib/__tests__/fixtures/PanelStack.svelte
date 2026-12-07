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
	<NumberField bind:value={rpm} label="RPM" />
	<TextField bind:value={note} label="A longer label" />
	<Folder title="Tuning">
		<NumberField bind:value={gain} label="Gain" />
		<NumberField bind:value={offset} label="Zero offset" />
	</Folder>
</Panel>
