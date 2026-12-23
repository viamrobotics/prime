<script lang="ts">
  import { mdiBackupRestore } from "@mdi/js";
  import { NumberField } from "@viamrobotics/prime-controls";

  const liveRpm = 1500;

  let targetRpm = $state(1450);
  let targetAngle = $state(45);
  let liveAngle = $state(90);
</script>

<div class="not-content flex w-72 flex-col gap-3">
  <NumberField
    label="Target RPM"
    step={10}
    bind:value={targetRpm}
    action={{
      icon: mdiBackupRestore,
      label: `Reset to ${liveRpm}`,
      disabled: targetRpm === liveRpm,
      onclick: () => {
        targetRpm = liveRpm;
      },
    }}
  />
  <NumberField
    label="Target angle"
    suffix="°"
    bind:value={targetAngle}
    action={{
      icon: mdiBackupRestore,
      label: `Reset to ${liveAngle}°`,
      text: `${liveAngle}°`,
      longestText: "-180°",
      disabled: targetAngle === liveAngle,
      onclick: () => {
        targetAngle = liveAngle;
      },
    }}
  />
  <NumberField label="Live angle" suffix="°" min={-180} max={180} bind:value={liveAngle} />
</div>
