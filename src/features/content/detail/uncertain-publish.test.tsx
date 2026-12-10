import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { ContentDetailSheet } from "./content-detail-sheet";

function idempotencyKeyOf(request: { variables?: Record<string, unknown> | null }) {
  return (request.variables?.input as { idempotencyKey: string }).idempotencyKey;
}

describe("Scenario C: publish outcome is uncertain after a timeout", () => {
  it("confirms a publish the server applied without sending it again", async () => {
    const user = userEvent.setup();
    const { render, server, requestsFor } = createHarness({
      settings: { publishTimeout: "commit" },
    });
    render(
      <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
    );

    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() => expect(publish).toBeEnabled());
    await user.click(publish);

    expect(
      await screen.findByText("Confirmed with the server after a delayed response."),
    ).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    expect(requestsFor("publishContent")).toHaveLength(1);
    expect(server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("PUBLISHED");
  });

  it("offers a safe retry with the same idempotency key when the publish was not applied", async () => {
    const user = userEvent.setup();
    const { render, server, requestsFor } = createHarness({ settings: { publishTimeout: "drop" } });
    render(
      <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
    );

    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() => expect(publish).toBeEnabled());
    await user.click(publish);

    expect(await screen.findByText("Publishing didn't go through")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
    expect(server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("DRAFT");

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    const attempts = requestsFor("publishContent");
    expect(attempts).toHaveLength(2);
    expect(idempotencyKeyOf(attempts[1])).toBe(idempotencyKeyOf(attempts[0]));
  });
});
