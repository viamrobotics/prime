<script lang="ts">
	import Icon from '../Icon/Icon.svelte';
	import {
		BUTTONS,
		type Direction,
		HOLD_DELAY_MS,
		isLocked,
		queryInput,
		REPEAT_INTERVAL_MS,
		spin
	} from './spin-buttons.ts';

	let stopHold: (() => void) | undefined;

	function onpointerdown(
		event: PointerEvent & { currentTarget: HTMLButtonElement },
		direction: Direction
	) {
		if (event.button !== 0) return;
		// Keeps focus where it is, as a native spin button does.
		event.preventDefault();
		const input = queryInput(event.currentTarget);
		if (!input || isLocked(input)) return;

		stopHold?.();
		spin(input, direction);

		const controller = new AbortController();
		let interval: ReturnType<typeof setInterval> | undefined;
		const timeout = setTimeout(() => {
			interval = setInterval(() => spin(input, direction), REPEAT_INTERVAL_MS);
		}, HOLD_DELAY_MS);

		stopHold = () => {
			clearTimeout(timeout);
			clearInterval(interval);
			controller.abort();
			stopHold = undefined;
		};

		const options = { signal: controller.signal };
		window.addEventListener('pointerup', stopHold, options);
		window.addEventListener('pointercancel', stopHold, options);
		window.addEventListener('blur', stopHold, options);
	}

	$effect(() => () => stopHold?.());
</script>

<!-- The spacer holds the stepper's place in the row. The box is positioned against the frame and widened by the frame's right padding, which it inherits, so it meets the border at any frame size. -->
<span aria-hidden="true" class="w-2 shrink-0 self-stretch"></span>
<span
	aria-hidden="true"
	data-number-stepper
	class={[
		'absolute inset-y-0 right-0 box-content w-2 overflow-hidden [padding-right:inherit]',
		'rounded-r-[calc(var(--radius-sm)-1px)] opacity-0 transition-opacity motion-reduce:transition-none',
		'group-focus-within/input:opacity-100 group-hover/input:opacity-100 pointer-coarse:opacity-100',
		'group-has-[>input:disabled]/input:invisible group-has-[>input[readonly]]/input:invisible'
	]}
>
	<span class="absolute inset-0 flex flex-col">
		{#each BUTTONS as { direction, icon } (direction)}
			<button
				type="button"
				tabindex="-1"
				data-step={direction}
				class="flex min-h-0 flex-1 items-center justify-center text-subtle-1 hover:bg-light hover:text-default"
				onpointerdown={(event) => onpointerdown(event, direction)}
			>
				<Icon {icon} size="xs" />
			</button>
		{/each}
	</span>
</span>
