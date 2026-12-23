<script lang="ts">
  import { HintButton } from "@viamrobotics/prime-controls";

  let notes = $state("");
</script>

<div class="not-content field-row w-72">
  <span class="flex items-center gap-2">
    <label class="control-label" for="notes">Notes</label>
    <HintButton
      label="Notes"
      hint="Saved with the recording"
      descriptionId="notes-hint"
    />
  </span>
  <textarea
    id="notes"
    class="input min-w-0 flex-1 input-compact"
    aria-describedby="notes-hint"
    rows="2"
    bind:value={notes}
  ></textarea>
</div>
