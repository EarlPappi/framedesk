import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { WorkspacePermissionsQuery } from "@/features/permissions/operations";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import { createHarness } from "@/test/harness";
import { PERMISSIONS_UNAVAILABLE_REASON } from "../publication-rules";
import { PROCESSING_POLL_INTERVAL_MS } from "../use-processing-polling";
import { ContentDetailSheet } from "./content-detail-sheet";

const unavailable = () =>
  HttpResponse.json(
    { errors: [{ message: "Service unavailable", extensions: { code: "INTERNAL_SERVER_ERROR" } }] },
    { status: 503 },
  );

function renderLookbook(harness: ReturnType<typeof createHarness>) {
  harness.render(
    <ContentDetailSheet workspaceId={WORKSPACE_IDS.northwind} contentId={CONTENT_IDS.lookbook} />,
  );
}

describe("Processing lifecycle", () => {
  it("unlocks publishing in the inspector when processing completes", async () => {
    let now = Date.parse("2026-12-10T09:00:00.000Z");
    const { render } = createHarness({ clock: { now: () => now } });
    render(
      <ContentDetailSheet
        workspaceId={WORKSPACE_IDS.northwind}
        contentId={CONTENT_IDS.timelapse}
      />,
    );

    const publish = await screen.findByRole("button", { name: "Publish" });
    expect(publish).toBeDisabled();

    now += 60_000;

    await waitFor(() => expect(screen.getByRole("button", { name: "Publish" })).toBeEnabled(), {
      timeout: PROCESSING_POLL_INTERVAL_MS + 1500,
    });
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});

describe("Permission refresh failures", () => {
  it("keeps the last confirmed permissions when a refresh fails", async () => {
    const harness = createHarness();
    renderLookbook(harness);
    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() => expect(publish).toBeEnabled());

    harness.intercept("WorkspacePermissions", unavailable);
    await act(() =>
      harness.client
        .refetchQueries({ include: [WorkspacePermissionsQuery] })
        .catch(() => undefined),
    );

    expect(screen.getByRole("button", { name: "Publish" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("fails closed with a retry when permissions were never confirmed", async () => {
    const user = userEvent.setup();
    const harness = createHarness();
    let failing = true;
    harness.intercept("WorkspacePermissions", () => (failing ? unavailable() : undefined));
    renderLookbook(harness);

    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() =>
      expect(publish).toHaveAccessibleDescription(
        expect.stringContaining(PERMISSIONS_UNAVAILABLE_REASON),
      ),
    );
    expect(publish).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByText("View only")).not.toBeInTheDocument();

    failing = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(screen.getByRole("button", { name: "Publish" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });
});

describe("Unconfirmed publish when the read-back also fails", () => {
  it("waits for a successful check instead of resending", async () => {
    const user = userEvent.setup();
    const harness = createHarness({ settings: { publishTimeout: "commit" } });
    renderLookbook(harness);
    const publish = await screen.findByRole("button", { name: "Publish" });
    await waitFor(() => expect(publish).toBeEnabled());

    let readBackFails = true;
    harness.intercept("ContentDetail", () => (readBackFails ? unavailable() : undefined));
    await user.click(publish);

    expect(
      await screen.findByText("We couldn't confirm whether it was published"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
    expect(harness.requestsFor("publishContent")).toHaveLength(1);

    readBackFails = false;
    await user.click(screen.getByRole("button", { name: "Check again" }));

    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    expect(harness.requestsFor("publishContent")).toHaveLength(1);
    expect(harness.server.db.findContent(CONTENT_IDS.lookbook)?.status).toBe("PUBLISHED");
  });
});

describe("Metadata save with an uncertain outcome", () => {
  async function editTitle(user: ReturnType<typeof userEvent.setup>, title: string) {
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), title);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
  }

  const hang = () =>
    new Promise<Response>((resolve) => setTimeout(() => resolve(unavailable()), 1500));

  it("confirms a save the server applied before the response was lost", async () => {
    const user = userEvent.setup();
    const harness = createHarness();
    harness.intercept("UpdateContentMetadata", async (body) => {
      await harness.server.handle(body);
      return hang();
    });
    renderLookbook(harness);

    await editTitle(user, "Winter Lookbook");

    expect((await screen.findAllByText("Changes saved")).length).toBeGreaterThan(0);
    expect(harness.requestsFor("updateContentMetadata")).toHaveLength(1);
    expect(harness.server.db.findContent(CONTENT_IDS.lookbook)?.title).toBe("Winter Lookbook");
  });

  it("keeps the draft and offers a safe retry when the save was not applied", async () => {
    const user = userEvent.setup();
    const harness = createHarness();
    harness.intercept("UpdateContentMetadata", hang);
    renderLookbook(harness);

    await editTitle(user, "Winter Lookbook");

    expect(
      await screen.findByText("Your changes weren't saved. It's safe to try again."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Winter Lookbook");
    expect(harness.server.db.findContent(CONTENT_IDS.lookbook)?.title).toBe(
      "Winter Collection Lookbook",
    );
  });
});
