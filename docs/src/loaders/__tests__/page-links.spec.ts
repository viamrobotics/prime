import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { collectEntries } from "../components";

const TABS_PAGE_URL =
  "https://docs.test/packages/prime-controls/components/tabs/";
const TABS_PAGE_PATH = "/packages/prime-controls/components/tabs/";
const LIB = fileURLToPath(
  new URL("../../../../packages/prime-controls/src/lib/", import.meta.url),
);
const MARKDOWN_HREF = /\]\(([^)]+)\)/g;

const tabsHrefs = async () => {
  const entries = await collectEntries(LIB, "pages");
  return entries
    .filter((entry) => entry.data.root === "tabs")
    .flatMap((entry) =>
      [...entry.doc.matchAll(MARKDOWN_HREF)].map((match) => match[1]),
    );
};

describe("prime-controls doc-block links in pages mode", () => {
  it("resolves a root link to the root's component page", async () => {
    const rootHrefs = (await tabsHrefs()).filter((href) => !href.includes("#"));

    expect(rootHrefs.length).toBeGreaterThan(0);
    expect(
      rootHrefs.map((href) => new URL(href, TABS_PAGE_URL).pathname),
    ).toEqual(rootHrefs.map(() => TABS_PAGE_PATH));
  });

  it("resolves a part link to its anchor on the root's component page", async () => {
    const hrefs = await tabsHrefs();

    const list = new URL(
      hrefs.find((href) => href.endsWith("#tabs-list"))!,
      TABS_PAGE_URL,
    );

    expect(list.pathname).toBe(TABS_PAGE_PATH);
    expect(list.hash).toBe("#tabs-list");
  });
});
