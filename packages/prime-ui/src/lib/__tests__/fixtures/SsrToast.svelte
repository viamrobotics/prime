<script lang="ts">
	import Toast from '../../Toast/Toast.svelte';
	import { provideToast } from '../../Toast/useToast.ts';

	provideToast({ placement: 'bottom-end' });
</script>

<Toast label="Messages" />
