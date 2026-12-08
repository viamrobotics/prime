<script lang="ts">
  import { Checkbox, Panel } from "@viamrobotics/prime-controls";

  let startAutomatically = $state(true);
  let showLabels = $state(false);
  let selectAll = $state(false);
  let someSelected = $state(true);
</script>

<div class="not-content flex w-64 flex-col gap-3">
  <Panel aria-label="Feed">
    <Checkbox label="Start feed automatically" bind:checked={startAutomatically} />
    <Checkbox
      label="Show labels"
      hint="Draws each frame's name over the scene"
      bind:checked={showLabels}
    />
    <Checkbox
      label="Select all cameras"
      bind:checked={selectAll}
      bind:indeterminate={someSelected}
    />
    <Checkbox label="Record audio" disabled />
    <Checkbox label="Accept terms" state="error" />
  </Panel>
  <p class="text-sm text-subtle-2">
    start: <code>{startAutomatically}</code>, labels: <code>{showLabels}</code>
  </p>
</div>
