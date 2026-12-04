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
	<NumberField bind:value={rpm} label="RPM" />
	<NumberField
		bind:value={offset}
		label="Offset"
		action={{
			icon: mdiBackupRestore,
			label: 'Reset offset',
			onclick: () => {
				offset = 0;
			}
		}}
	/>
	<Slider
		bind:value={power}
		label="Power"
		hint="Fraction of full power"
		min={0}
		max={1}
		step={0.01}
	/>
	<TextField bind:value={note} label={longLabel} />
	<ToggleButtons
		bind:value={mode}
		label="Mode"
		items={[
			{ value: 'a', label: 'A' },
			{ value: 'b', label: 'B' }
		]}
	/>
	<NumberField bind:value={unnamed} aria-label="Unnamed" />
	<p>A note that spans the grid</p>
</div>
