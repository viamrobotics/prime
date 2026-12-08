<script lang="ts">
  import { NumberField } from "@viamrobotics/prime-controls";

  let timeout = $state<number | undefined>(30);
</script>

<div class="not-content flex w-56 flex-col gap-3">
  <NumberField label="Timeout" suffix="s" min={0} clearable bind:value={timeout} />
  <p class="text-sm text-subtle-2">timeout: <code>{timeout ?? "unset"}</code></p>
</div>
