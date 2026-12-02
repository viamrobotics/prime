<script lang="ts">
	import { mdiBackupRestore } from '@mdi/js';

	import NumberField from '../../NumberField/NumberField.svelte';
	import Slider from '../../Slider/Slider.svelte';
	import TextField from '../../TextField/TextField.svelte';
	import ToggleButtons from '../../ToggleButtons/ToggleButtons.svelte';

	interface Props {
		longLabel: string;
	}

	const { longLabel }: Props = $props();

	let rpm = $state(10);
	let offset = $state(0);
	let power = $state(0.5);
	let note = $state('');
	let mode = $state('a');
	let unnamed = $state(1);
</script>

<div class="field-grid w-100 gap-y-2" data-testid="grid">
	<NumberField label="RPM" bind:value={rpm} />
	<NumberField
		label="Offset"
		bind:value={offset}
		action={{
			icon: mdiBackupRestore,
			label: 'Reset offset',
			onclick: () => {
				offset = 0;
			}
		}}
	/>
	<Slider
		label="Power"
		hint="Fraction of full power"
		min={0}
		max={1}
		step={0.01}
		bind:value={power}
	/>
	<TextField label={longLabel} bind:value={note} />
	<ToggleButtons
		label="Mode"
		items={[
			{ value: 'a', label: 'A' },
			{ value: 'b', label: 'B' }
		]}
		bind:value={mode}
	/>
	<NumberField aria-label="Unnamed" bind:value={unnamed} />
	<p>A note that spans the grid</p>
</div>
