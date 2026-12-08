import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";

import PageIndex from "../PageIndex.astro";

const page = (id: string, title: string, description: string, order?: number) => ({
  id,
  data: { title, description, sidebar: order === undefined ? {} : { order } },
});

vi.mock("astro:content", () => ({
  getCollection: async () => [
    page("packages/demo/components/zeta", "Zeta", "The last ordered page.", 30),
    page("packages/demo/components/beta/index", "Beta", "Unreachable index id.", 99),
    page("packages/demo/components/alpha", "Alpha", "Unordered, sorts by slug.", undefined),
    page("packages/demo/components/gamma", "Gamma", "The first ordered page.", 5),
    page("packages/demo/components/delta/nested", "Nested", "Too deep.", 1),
    page("packages/demo/other/outside", "Outside", "Another folder.", 1),
    page("packages/demo/components-extra/sibling", "Sibling", "Prefix lookalike.", 1),
  ],
}));

const renderIndex = async () => {
  const container = await AstroContainer.create();
  return container.renderToString(PageIndex, { props: { directory: "packages/demo/components" } });
};

const hrefsOf = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(([, href]) => href);

describe("PageIndex", () => {
  it("orders pages by sidebar.order, then unordered pages by slug", async () => {
    const html = await renderIndex();

    expect(hrefsOf(html)).toEqual([
      "./components/gamma/",
      "./components/zeta/",
      "./components/alpha/",
    ]);
  });

  it("shows each page's title as the link text and its description after it", async () => {
    const html = await renderIndex();

    expect(html).toMatch(/<a\b[^>]*>Gamma<\/a>\s*\. The first ordered page\./);
    expect(html).toMatch(/<a\b[^>]*>Alpha<\/a>\s*\. Unordered, sorts by slug\./);
  });

  it("leaves out pages nested deeper than one level and pages outside the directory", async () => {
    const html = await renderIndex();

    expect(html).not.toContain("Nested");
    expect(html).not.toContain("Outside");
    expect(html).not.toContain("Sibling");
  });
});
