# Reproducing the failure scenarios

Every scenario is deterministic and can be triggered in two ways:

- **Scenario panel:** select **Scenarios** in the header. It controls the in-browser backend: roles, latency and injected failures.
- **URL preset:** add `?scenario=<id>` to the first URL you load. Presets apply when the app starts.

Reloading the page resets all data and scenarios. **Reset demo** in the panel does the same without a reload.

| Preset id          | Effect                                                      |
| ------------------ | ----------------------------------------------------------- |
| `slow-workspace`   | Northwind Studios content requests take 4 seconds           |
| `publish-timeout`  | The next publish is applied, but its response never arrives |
| `publish-lost`     | The next publish times out without being applied            |
| `partial-response` | Video thumbnails fail to resolve (partial data)             |
| `content-outage`   | Content list requests fail with HTTP 503                    |

Default roles: **Owner** in Northwind Studios and **Editor** in Harbor Media.

---

## Scenario A: switching workspace while a request is pending

1. Open `/?scenario=slow-workspace`. Northwind Studios starts loading and shows the skeleton.
2. Within 4 seconds, open the workspace switcher and choose **Harbor Media**.
3. Harbor Media's content appears immediately.
4. Wait for the delayed Northwind response to complete. Harbor Media stays unchanged, and no Northwind content appears.

**Why it works:** results are cached per workspace, the view only reads the current workspace's entry, the previous request is aborted, and local UI state is remounted per workspace. See [Architecture §6](ARCHITECTURE.md#6-workspace-isolation-scenario-a).

**Test:** `src/features/content/list/workspace-isolation.test.tsx`

## Scenario B: permissions change while content is open

1. Open **Winter Collection Lookbook** in Northwind Studios. You are an Owner, and **Publish** is enabled.
2. Open **Scenarios**. Turn off **Notify the app of role changes**, then set Northwind Studios to **Editor**. This simulates an administrator changing your role from elsewhere: the server changes, the client is not told.
3. Close the panel. The inspector still shows Publish as enabled, which reflects the client's last known permissions.
4. Select **Publish**.
   - The server rejects it with `FORBIDDEN`.
   - The inspector shows "You don't have permission to publish" and suggests asking a workspace owner for access.
   - Permissions are refetched: the header badge changes to **Editor**, and Publish becomes disabled with the reason "Only workspace owners can publish content."
   - **Edit** is still available, because editors can edit metadata.

Variations:

- Leave **Notify the app** on to see the interface update immediately on a role change, without a reload.
- Change the role silently and switch to another tab and back. The focus refetch picks up the change.
- Set the role to **Viewer** to see editing disappear ("View only").

**Test:** `src/features/content/detail/permission-change.test.tsx`

## Scenario C: uncertain publish outcome

### C1: the server applied the change, but the response was lost

1. Open `/w/ws_northwind/content/cnt_nw_lookbook?scenario=publish-timeout`, or arm **C · Next publish times out → Applied, no response** in the panel.
2. Select **Publish**. The button shows "Publishing…".
3. After 6 seconds the client times out. The inspector does not show success or failure. It shows "This is taking longer than usual" while it reads the content back.
4. The server reports the content as published, so the inspector shows **Published** and the usual "Published" toast appears, exactly as for a normal publish. The mutation was sent exactly once.

### C2: the request was never applied

1. Arm **C · Next publish times out → Not applied** (or use `?scenario=publish-lost`).
2. Select **Publish**. After the timeout, the read-back shows the content is still a draft.
3. The inspector shows "Publishing didn't go through". Publish stays disabled, so no blind repeat is possible, and **Try again** is offered.
4. **Try again** resends the request with the **same idempotency key**. Even if the original request arrived late, the server would apply the change only once.

If the read-back itself fails, the inspector shows "We couldn't confirm whether it was published" with **Check again**, and still does not resend the change.

**Test:** `src/features/content/detail/uncertain-publish.test.tsx`

## Scenario D: publishing content that is still processing

1. Open **Q4 Creator Spotlight: Interview Raw Cut** (or select **D · Processing video → Open** in the panel).
2. The inspector shows a live processing indicator. **Publish** is disabled with the reason "Processing N%. Publishing unlocks when it's ready."
3. To see the server enforce the rule, turn on **Bypass client permission guards** in the panel and select **Publish**. The server rejects the request with `CONTENT_NOT_READY` and the content remains a draft.

Progress updates live in both the table and the inspector, without pressing Refresh. **City Nights Timelapse** finishes processing about 35 seconds after the app loads: watch its row reach Ready, or keep it open to see Publish unlock without a reload. **Q4 Creator Spotlight** keeps processing for about six and a half minutes after load, leaving time to demonstrate the guard. **Archive Restoration Reel** shows the failed processing state.

**Test:** `src/features/content/detail/processing-guard.test.tsx`

---

## Additional scenarios

### Partial responses

Turn on **Thumbnail service down** (or use `?scenario=partial-response`). Video thumbnail fields fail with `THUMBNAIL_UNAVAILABLE` while the rest of each item resolves. The list renders every item with placeholders for the missing thumbnails, and shows a warning.

### Service outage

Turn on **Content service outage** (or use `?scenario=content-outage`). If no data is cached, the list shows an error state with **Try again**. If cached data exists, it stays visible with a warning. Turn the outage off and retry to recover.

### Concurrent edits (stale data)

1. Open any item and select **Edit**. Change the title.
2. In the panel, select **Concurrent edit → Simulate**. Another user saves the item, and its revision increases.
3. Select **Save changes**. The server rejects the stale version with `VERSION_CONFLICT`. The form keeps your draft and offers **Discard mine and view latest** or **Overwrite with my changes**.

**Test:** `src/features/content/detail/edit-conflict.test.tsx`
