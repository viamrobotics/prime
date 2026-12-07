<script lang="ts">
  import Sandbox from "@docs/Sandbox.svelte";
  import { CODE_SNIPPET_LANGUAGES } from "@viamrobotics/prime-ui";

  import SandboxCodeSnippet from "./SandboxCodeSnippet.svelte";
</script>

<Sandbox
  name="CodeSnippet"
  component={SandboxCodeSnippet}
  showCode={false}
  controls={{
    language: {
      kind: "select",
      label: "Language",
      default: "json",
      options: [...CODE_SNIPPET_LANGUAGES],
    },
    wrapLines: { kind: "boolean", label: "Wrap lines", default: false },
  }}
/>
