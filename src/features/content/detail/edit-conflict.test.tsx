import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentDetailSheet } from "./content-detail-sheet";

describe("Editing metadata against a stale version", () => {
  it("detects a concurrent edit and lets the user overwrite deliberately", async () => {
    const user = userEvent.setup();
    const { render, server } = createHarness();
    render(
      <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
    );

    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const title = screen.getByLabelText("Title");
    await user.clear(title);
    await user.type(title, "Winter Lookbook 2026");

    server.simulateConcurrentEdit(CONTENT_IDS.lookbook);
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Someone else changed this content")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Winter Lookbook 2026");

    await user.click(screen.getByRole("button", { name: "Overwrite with my changes" }));

    expect(await screen.findByText("Changes saved")).toBeInTheDocument();
    expect(server.db.findContent(CONTENT_IDS.lookbook)).toMatchObject({
      title: "Winter Lookbook 2026",
      version: 3,
    });
  });
});
