import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentBrowser } from "./content-browser";

describe("ContentBrowser", () => {
  it("keeps cached results visible when a refresh fails", async () => {
    const user = userEvent.setup();
    const { render, server } = createHarness();
    render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    await screen.findAllByText("Winter Collection Lookbook");

    act(() => server.updateSettings({ contentServiceDown: true }));
    await user.click(screen.getByRole("button", { name: "Refresh content" }));

    expect(await screen.findByText("Showing saved results")).toBeInTheDocument();
    expect(screen.getByText(/temporarily unavailable/)).toBeInTheDocument();
    expect(screen.getAllByText("Winter Collection Lookbook").length).toBeGreaterThan(0);
  });

  it("renders partial data when some fields fail", async () => {
    const { render } = createHarness({ settings: { thumbnailServiceDown: true } });
    render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );

    expect(await screen.findByText("Some thumbnails couldn't be loaded")).toBeInTheDocument();
    expect(screen.getByText("10 items in Northwind Studios")).toBeInTheDocument();
  });
});
