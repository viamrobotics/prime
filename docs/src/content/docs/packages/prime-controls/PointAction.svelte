<script lang="ts">
  import { mdiBackupRestore } from "@mdi/js";
  import { Point, type PointAxis, type PointValue } from "@viamrobotics/prime-controls";

  const live: PointValue = { x: 312.4, y: -80.1, z: 420 };

  let target = $state<PointValue>({ x: 312.4, y: -75, z: 420 });

  const restore = (axis: PointAxis) => {
    const value = live[axis];
    if (value !== undefined) target = { ...target, [axis]: value };
  };
</script>

<div class="not-content w-96">
  <Point
    label="Target"
    step={0.1}
    bind:value={target}
    resolveAction={(axis) => ({
      icon: mdiBackupRestore,
      label: `Reset ${axis.toUpperCase()} to ${live[axis]}`,
      disabled: target[axis] === live[axis],
      onclick: () => restore(axis),
    })}
  />
</div>
