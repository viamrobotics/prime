<script lang="ts">
	import RadioGroupRoot from '../../RadioGroup.svelte';
	import RadioGroupItem from '../../RadioGroupItem.svelte';

	let value = $state<string>();
</script>

<RadioGroupRoot bind:value aria-label="Contact" name="contact">
	<RadioGroupItem class="wrapper-class" value="email" description="We send a code.">
		{#snippet details()}
			<input aria-label="Email address" />
		{/snippet}
		Email
	</RadioGroupItem>
	<RadioGroupItem value="sms" description="Standard rates apply.">Text message</RadioGroupItem>
	<RadioGroupItem class="plain-class" value="none">None</RadioGroupItem>
</RadioGroupRoot>
