<script lang="ts">
  import { MultiSelect, Panel, Select } from "@viamrobotics/prime-controls";

  const modes = [
    { value: "orbit", label: "Orbit" },
    { value: "fly", label: "Fly" },
    { value: "walk", label: "Walk" },
  ];
  const layers = [
    { value: "grid", label: "Grid" },
    { value: "axes", label: "Axes" },
    { value: "labels", label: "Labels" },
  ];

  let mode = $state("orbit");
  let shown = $state(["grid", "axes"]);
</script>

<div class="not-content flex w-64 flex-col gap-3">
  <Panel aria-label="Camera">
    <Select items={modes} bind:value={mode} label="Mode" />
    <MultiSelect
      items={layers}
      bind:value={shown}
      label="Layers"
      placeholder="Pick layers"
    />
  </Panel>
  <p class="text-sm text-subtle-2">layers: <code>{shown.join(", ")}</code></p>
</div>
