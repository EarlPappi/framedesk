"use client";

import { useApolloClient } from "@apollo/client/react";
import { ArrowUpRight, FlaskConical, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import type { Role } from "@/graphql/__generated__/graphql";
import { WorkspacePermissionsQuery } from "@/features/permissions/operations";
import { ROLE_LABELS } from "@/features/permissions/roles";
import { useWorkspaces } from "@/features/workspaces/use-workspaces";
import { describeError } from "@/lib/graphql/errors";
import { CONTENT_IDS, WORKSPACE_IDS } from "@/mocks/seed";
import type { PublishTimeoutMode, ScenarioSettings } from "@/mocks/server";
import { useDevSettings } from "./dev-settings";
import { useMockServer } from "./mock-server-context";

const ROLES: Role[] = ["OWNER", "EDITOR", "VIEWER"];

/**
 * Controls for the in-browser backend. Changes here model events that
 * happen on the server, outside this client's knowledge.
 */
export function ScenarioPanel() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Scenarios"
      >
        <FlaskConical />
        <span className="hidden sm:inline">Scenarios</span>
      </Button>
      {open && (
        <Sheet
          open={open}
          onOpenChange={setOpen}
          title="Scenario controls"
          description="Simulate backend events and failures"
        >
          <ScenarioControls onNavigate={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

function ScenarioControls({ onNavigate }: { onNavigate: () => void }) {
  const client = useApolloClient();
  const { server, snapshot } = useMockServer();
  const { bypassClientGuards, setBypassClientGuards } = useDevSettings();
  const { workspaces } = useWorkspaces();
  const toast = useToast();
  const params = useParams<{ workspaceId?: string; contentId?: string }>();
  const [notifyRoleChange, setNotifyRoleChange] = useState(true);
  const { settings, roles } = snapshot;

  const resetDemo = async () => {
    server.reset();
    setBypassClientGuards(false);
    try {
      await client.resetStore();
    } catch (error) {
      // Resetting cancels requests that are still in flight; that is expected.
      if (error instanceof Error && error.name === "AbortError") return;
      toast({ tone: "danger", title: "Couldn't reload data", description: describeError(error) });
    }
  };

  const refetchActive = () => void client.refetchQueries({ include: "active" });

  const updateSettings = (patch: Partial<ScenarioSettings>, refetch = false) => {
    server.updateSettings(patch);
    if (refetch) refetchActive();
  };

  const changeRole = (workspaceId: string, role: Role) => {
    server.setRole(workspaceId, role);
    if (notifyRoleChange) void client.refetchQueries({ include: [WorkspacePermissionsQuery] });
  };

  return (
    <div className="divide-border flex flex-col divide-y">
      <Section
        title="Roles"
        description="Change your role on the server. Turn off notification to simulate a change made elsewhere (Scenario B)."
      >
        {workspaces?.map((workspace) => (
          <Row key={workspace.id} label={workspace.name}>
            <Select
              aria-label={`Role in ${workspace.name}`}
              value={roles[workspace.id] ?? "VIEWER"}
              onChange={(event) => changeRole(workspace.id, event.target.value as Role)}
              className="h-8 w-32 text-[13px]"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </Row>
        ))}
        <ToggleRow
          label="Notify the app of role changes"
          hint="When off, the app learns about the change on its next request, poll or tab focus."
          checked={notifyRoleChange}
          onCheckedChange={setNotifyRoleChange}
        />
      </Section>

      <Section title="Failure scenarios">
        <ToggleRow
          label="A · Slow workspace"
          hint="Northwind Studios content takes 4 seconds. Switch workspace while it loads."
          checked={settings.slowWorkspace !== null}
          onCheckedChange={(checked) =>
            updateSettings({
              slowWorkspace: checked
                ? { workspaceId: WORKSPACE_IDS.northwind, delayMs: 4000 }
                : null,
            })
          }
        />
        <Row
          label="C · Next publish times out"
          hint="Armed for one request. The client gives up after 6 seconds."
        >
          <Select
            aria-label="Publish timeout mode"
            value={settings.publishTimeout}
            onChange={(event) =>
              updateSettings({ publishTimeout: event.target.value as PublishTimeoutMode })
            }
            className="h-8 w-40 text-[13px]"
          >
            <option value="off">Off</option>
            <option value="commit">Applied, no response</option>
            <option value="drop">Not applied</option>
          </Select>
        </Row>
        <Row label="D · Processing video" hint="Publishing is blocked until encoding finishes.">
          <Button asChild size="sm" variant="ghost">
            <Link
              href={`/w/${WORKSPACE_IDS.northwind}/content/${CONTENT_IDS.interviewRawCut}`}
              onClick={onNavigate}
            >
              Open
              <ArrowUpRight />
            </Link>
          </Button>
        </Row>
        <ToggleRow
          label="Thumbnail service down"
          hint="Video thumbnails fail, so lists return partial data with errors."
          checked={settings.thumbnailServiceDown}
          onCheckedChange={(checked) => updateSettings({ thumbnailServiceDown: checked }, true)}
        />
        <ToggleRow
          label="Content service outage"
          hint="Content list requests fail with HTTP 503."
          checked={settings.contentServiceDown}
          onCheckedChange={(checked) => updateSettings({ contentServiceDown: checked }, true)}
        />
        <Row
          label="Concurrent edit"
          hint={
            params.contentId
              ? "Another user saves the open item. Your next save will conflict."
              : "Open an item first."
          }
        >
          <Button
            size="sm"
            disabled={!params.contentId}
            onClick={() => params.contentId && server.simulateConcurrentEdit(params.contentId)}
          >
            Simulate
          </Button>
        </Row>
      </Section>

      <Section title="Client">
        <ToggleRow
          label="Bypass client permission guards"
          hint="Enables actions the UI would block, to show the server rejecting them."
          checked={bypassClientGuards}
          onCheckedChange={setBypassClientGuards}
        />
      </Section>

      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <p className="text-muted-foreground text-xs">
          Data and scenarios also reset on page reload.
        </p>
        <Button size="sm" onClick={() => void resetDemo()}>
          <RotateCcw />
          Reset demo
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 px-5 py-4">
      <div>
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {description && <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[13px] font-medium">
          {label}
        </label>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
