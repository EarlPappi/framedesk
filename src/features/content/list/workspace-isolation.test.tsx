import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentBrowser } from "./content-browser";

const NORTHWIND_TITLE = "Winter Collection Lookbook";
const HARBOR_TITLE = "Photo Essay: The Fishing Fleet";
const SLOW_MS = 400;

function slowNorthwind() {
  return createHarness({
    settings: { slowWorkspace: { workspaceId: WORKSPACE_IDS.northwind, delayMs: SLOW_MS } },
  });
}

async function waitPastSlowResponse() {
  await new Promise((resolve) => setTimeout(resolve, SLOW_MS + 200));
}

describe("Scenario A: switching workspace while a request is pending", () => {
  it("never shows the delayed response from the previous workspace", async () => {
    const { render } = slowNorthwind();
    const { rerender } = render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    expect(screen.getByRole("status", { name: "Loading content" })).toBeInTheDocument();

    // Same component instance, new workspace: the hardest case for stale data.
    rerender(<ContentBrowser workspaceId={WORKSPACE_IDS.harbor} workspaceName="Harbor Media" />);

    expect((await screen.findAllByText(HARBOR_TITLE)).length).toBeGreaterThan(0);
    await waitPastSlowResponse();

    expect(screen.queryByText(NORTHWIND_TITLE)).not.toBeInTheDocument();
    expect(screen.getByText(/8 items in Harbor Media/)).toBeInTheDocument();
  });

  it("keeps each workspace's results in its own cache entry", async () => {
    const { render, client } = createHarness();
    const { rerender } = render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    await screen.findAllByText(NORTHWIND_TITLE);

    rerender(<ContentBrowser workspaceId={WORKSPACE_IDS.harbor} workspaceName="Harbor Media" />);
    await screen.findAllByText(HARBOR_TITLE);

    const snapshot = client.cache.extract() as Record<string, Record<string, unknown> | undefined>;
    const keys = Object.keys(snapshot.ROOT_QUERY ?? {}).filter((key) =>
      key.startsWith("workspaceContent"),
    );
    expect(keys).toHaveLength(2);
    expect(keys.some((key) => key.includes(WORKSPACE_IDS.northwind))).toBe(true);
    expect(keys.some((key) => key.includes(WORKSPACE_IDS.harbor))).toBe(true);
    await waitFor(() => expect(screen.queryByText(NORTHWIND_TITLE)).not.toBeInTheDocument());
  });
});
