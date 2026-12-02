<script lang="ts">
  import { mdiBackupRestore } from "@mdi/js";
  import { NumberField } from "@viamrobotics/prime-controls";

  const live = 1500;

  let target = $state(1450);
</script>

<div class="not-content w-72">
  <NumberField
    label="Target RPM"
    step={10}
    bind:value={target}
    action={{
      icon: mdiBackupRestore,
      label: `Reset to ${live}`,
      disabled: target === live,
      onclick: () => {
        target = live;
      },
    }}
  />
</div>
