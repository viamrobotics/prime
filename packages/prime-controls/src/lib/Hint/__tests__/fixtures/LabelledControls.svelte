<script lang="ts">
	import FileField from '../../../FileField/FileField.svelte';
	import { MultiSelect } from '../../../Select/multi-select.ts';
	import NumberField from '../../../NumberField/NumberField.svelte';
	import Point from '../../../Point/Point.svelte';
	import { Select } from '../../../Select/select.ts';
	import Slider from '../../../Slider/Slider.svelte';
	import TextField from '../../../TextField/TextField.svelte';
	import { ToggleButtons } from '../../../ToggleButtons/toggle-buttons.ts';

	let { disabled, inFieldset }: { disabled?: boolean; inFieldset?: boolean } = $props();

	const items = [
		{ value: 'a', label: 'A' },
		{ value: 'b', label: 'B' }
	];
</script>

<fieldset disabled={inFieldset}>
	<TextField label="Text" {disabled} />
	<FileField label="File" {disabled} />
	<NumberField label="Number" {disabled} />
	<Point label="Point" value={{ x: 1, y: 2 }} {disabled} />
	<Slider label="Slider" value={1} {disabled} />
	<ToggleButtons label="Toggle" {items} {disabled} />
	<Select label="Select" {items} {disabled} />
	<MultiSelect label="Multi" {items} {disabled} />
</fieldset>
