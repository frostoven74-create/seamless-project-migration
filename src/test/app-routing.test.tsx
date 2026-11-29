import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { NAV } from "@/components/site/nav";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("resolves every navigation destination to a real page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const item of NAV) {
      const matches = router.matchRoutes(item.to);
      expect(matches.at(-1)?.routeId, item.to).not.toBe(rootRouteId);
    }
  });
});
