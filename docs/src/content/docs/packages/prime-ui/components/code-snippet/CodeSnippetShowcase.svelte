<script lang="ts">
  import { CodeSnippet, CODE_SNIPPET_LANGUAGES } from "@viamrobotics/prime-ui";

  import { samples } from "./samples";
</script>

<div class="not-content flex flex-col gap-6">
  {#each CODE_SNIPPET_LANGUAGES as language (language)}
    <div class="flex flex-col gap-2">
      <h4 class="text-xs font-medium text-subtle-2 uppercase">{language}</h4>
      <CodeSnippet code={samples[language]} {language} />
    </div>
  {/each}
</div>
