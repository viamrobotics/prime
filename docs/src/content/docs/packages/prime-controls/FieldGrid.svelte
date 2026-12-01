<script lang="ts">
  import { NumberField, Slider, TextField } from "@viamrobotics/prime-controls";

  let rpm = $state(60);
  let power = $state(0.5);
  let name = $state("left-wheel");
</script>

<div class="not-content field-grid w-80 gap-y-2">
  <NumberField label="RPM" bind:value={rpm} />
  <Slider label="Power" min={0} max={1} step={0.01} bind:value={power} />
  <TextField label="Motor name" bind:value={name} />
  <div class="field-row">
    <span class="control-label">Measured position</span>
    <span class="readout">
      <span class="readout-value">312.40</span>
      <span class="readout-suffix">mm</span>
    </span>
  </div>
</div>
