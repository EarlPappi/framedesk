import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { SEARCH_DEBOUNCE_MS } from "../use-content-filters";
import { PROCESSING_POLL_INTERVAL_MS } from "../use-processing-polling";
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

  it("clears the search box and every filter from the toolbar", async () => {
    const user = userEvent.setup();
    const { render } = createHarness();
    render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    await screen.findByText("10 items in Northwind Studios");

    await user.type(screen.getByRole("searchbox", { name: "Search content" }), "lookbook");
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by type" }), "IMAGE");
    expect(await screen.findByText("1 item in Northwind Studios")).toBeInTheDocument();
    expect(window.location.search).toContain("q=lookbook");

    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(screen.getByRole("searchbox", { name: "Search content" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Filter by type" })).toHaveValue("");
    expect(await screen.findByText("10 items in Northwind Studios")).toBeInTheDocument();
    // The cleared search must not be written back once the debounce settles.
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS + 100));
    expect(window.location.search).toBe("");
    expect(screen.getByRole("searchbox", { name: "Search content" })).toHaveValue("");
  });

  it("clears the search box from the no-results state", async () => {
    const user = userEvent.setup();
    const { render } = createHarness();
    render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    await screen.findByText("10 items in Northwind Studios");

    await user.type(screen.getByRole("searchbox", { name: "Search content" }), "no such title");
    expect(await screen.findByText("No matching content")).toBeInTheDocument();

    const clearButtons = screen.getAllByRole("button", { name: "Clear filters" });
    await user.click(clearButtons[clearButtons.length - 1]);

    expect(screen.getByRole("searchbox", { name: "Search content" })).toHaveValue("");
    expect(await screen.findByText("10 items in Northwind Studios")).toBeInTheDocument();
  });

  it("updates processing progress without a manual refresh", async () => {
    let now = Date.parse("2026-12-10T09:00:00.000Z");
    const { render } = createHarness({ clock: { now: () => now } });
    render(
      <ContentBrowser workspaceId={WORKSPACE_IDS.northwind} workspaceName="Northwind Studios" />,
    );
    const row = (await screen.findAllByText("City Nights Timelapse"))[0].closest("tr")!;
    const progress = () => within(row).getByRole("progressbar").getAttribute("aria-valuenow");
    const initial = progress();

    now += 20_000;

    await waitFor(() => expect(progress()).not.toBe(initial), {
      timeout: PROCESSING_POLL_INTERVAL_MS + 1500,
    });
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
