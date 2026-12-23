<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { DistributiveOmit } from '../../../__tests__/fixtures/distributive-omit.ts';

	import Point from '../../Point.svelte';
	import type { PointAxis } from '../../point.ts';

	type Props = DistributiveOmit<ComponentProps<typeof Point>, 'wrapField'> & {
		messageAxis?: PointAxis;
	};

	const { messageAxis, ...rest }: Props = $props();

	const messageId = $props.id();
</script>

<p id={messageId}>Moved since your edit</p>
<Point {...rest}>
	{#snippet wrapField(axis, field)}
		<div data-testid="wrapper-{axis}">
			{@render field(axis === messageAxis ? messageId : undefined)}
		</div>
	{/snippet}
</Point>
