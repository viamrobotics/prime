<script lang="ts">
  import { Point, type PointValue } from "@viamrobotics/prime-controls";

  let velocity = $state<PointValue>({ x: 0, y: 250, z: -1000 });
</script>

<div class="not-content @container w-96 max-w-full resize-x overflow-auto p-1">
  <Point
    label="Linear velocity"
    suffix="mm/s"
    stacking="manual"
    axesClass="flex-col @md:flex-row"
    bind:value={velocity}
  />
</div>
