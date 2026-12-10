import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentDetailSheet } from "./content-detail-sheet";

describe("Scenario D: publishing content that is still processing", () => {
  it("explains why publishing is unavailable", async () => {
    const { render } = createHarness();
    render(
      <ContentDetailSheet
        workspaceId={WORKSPACE_IDS.northwind}
        contentId={CONTENT_IDS.interviewRawCut}
      />,
    );

    const publish = await screen.findByRole("button", { name: "Publish" });
    expect(publish).toBeDisabled();
    expect(publish).toHaveAccessibleDescription(
      /Processing \d+%. Publishing unlocks when it's ready./,
    );
    expect(screen.getByRole("progressbar", { name: "Processing" })).toBeInTheDocument();
  });

  it("is rejected by the server even when the client guard is bypassed", async () => {
    const user = userEvent.setup();
    const { render, server, requestsFor } = createHarness({ bypassClientGuards: true });
    render(
      <ContentDetailSheet
        workspaceId={WORKSPACE_IDS.northwind}
        contentId={CONTENT_IDS.interviewRawCut}
      />,
    );

    await user.click(await screen.findByRole("button", { name: "Publish" }));

    expect(await screen.findByText(/still processing and cannot be published/)).toBeInTheDocument();
    expect(requestsFor("publishContent")).toHaveLength(1);
    expect(server.db.findContent(CONTENT_IDS.interviewRawCut)?.status).toBe("DRAFT");
  });
});
