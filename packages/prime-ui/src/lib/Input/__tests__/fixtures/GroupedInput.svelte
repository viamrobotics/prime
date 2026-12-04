<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	import type { FieldState } from '../../../Field/state.ts';

	import Input from '../../Input.svelte';
	import InputGroup from '../../InputGroup.svelte';

	interface Props {
		disabled?: boolean;
		readonly?: boolean;
		state?: FieldState;
		groupClass?: ClassValue;
		actionDisabled?: boolean;
		onpointerdown?: (event: PointerEvent) => void;
	}

	const { disabled, readonly, state, groupClass, actionDisabled, onpointerdown }: Props = $props();
</script>

<InputGroup class={groupClass} data-testid="group" {onpointerdown}>
	<Input aria-label="Weight" {disabled} {readonly} {state} />
	<span data-testid="suffix">kg</span>
	<span aria-label="Note" contenteditable="true" role="textbox" data-testid="editable"></span>
	<span aria-label="Unit" role="button" data-testid="role-button"></span>
	<button type="button" disabled={actionDisabled} data-testid="action">Clear</button>
</InputGroup>
