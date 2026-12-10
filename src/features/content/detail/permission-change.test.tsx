import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentDetailSheet } from "./content-detail-sheet";

describe("Scenario B: permissions change while content is open", () => {
  it("handles a rejected publish and adapts to the new role", async () => {
    const user = userEvent.setup();
    const { render, server } = createHarness();
    render(
      <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
    );

    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() => expect(publish).toBeEnabled());

    // Demoted on the server without the client being told.
    server.setRole(WORKSPACE_IDS.northwind, "EDITOR");
    await user.click(publish);

    expect(await screen.findByText(/no longer have permission/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled());
    expect(screen.getByText("Only owners can publish. You are an editor.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
    expect(server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("DRAFT");
  });

  it("hides editing when the role drops to viewer", async () => {
    const { render, server, client } = createHarness();
    render(
      <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
    );
    await screen.findByRole("button", { name: "Edit" });

    server.setRole(WORKSPACE_IDS.northwind, "VIEWER");
    await client.refetchQueries({ include: "active" });

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument(),
    );
    expect(screen.getByText("View only")).toBeInTheDocument();
  });
});
