# Architecture

This document explains the main technical decisions and the trade-offs behind them.

## Overview

```
Browser
├── Next.js App Router (client-rendered feature tree)
│   ├── URL ─────────────── workspace, selected content, filters
│   ├── Apollo Client ───── server state (normalised cache)
│   └── React state ─────── ephemeral UI state (drafts, request lifecycles)
│
│      HTTP POST /api/graphql
│
└── Service worker (MSW) ─→ MockGraphQLServer
                              ├── graphql-js executing the real schema
                              ├── authorisation, validation, idempotency
                              └── scenario controls (latency, failures)
```

## 1. Application shell

**Decision:** Next.js App Router, with the feature tree rendered on the client.

The backend runs in a service worker, so no data exists on the server to render. Routes are still real App Router segments:

- `/w/[workspaceId]` renders the workspace shell and content list in a layout.
- `/w/[workspaceId]/content/[contentId]` renders the inspector as the page inside that layout.

Because the list lives in the layout, opening and closing items keeps the list mounted, along with its scroll position, filter drafts and cache subscriptions. Every state can be deep-linked.

The root provider holds back rendering until the service worker is active, so no request can escape before the backend exists.

**Trade-off:** no server rendering of data. With a real API, the list query would move to a Server Component or be streamed with Apollo's Next.js integration, and the client cache hydrated from it.

## 2. Mock GraphQL server

**Decision:** execute the real SDL with graphql-js, behind MSW, at the network layer.

The alternatives were an Apollo `SchemaLink` or hand-written MSW responses. Running the schema behind HTTP means:

- Apollo exercises its real transport: request serialisation, HTTP status codes, aborts and timeouts.
- Validation, partial data and error paths come from graphql-js itself, not hand-crafted JSON.
- The same server runs in the browser (service worker) and in tests (`msw/node`), so tests exercise the same code path as the demo.

The server is written as if it were the real backend. It owns all rules: authorisation, validation, the processing state machine, optimistic concurrency and idempotency. It does not trust anything the client claims.

Data is seeded deterministically. Processing progress is derived from an injectable clock, so it advances in the demo and is fully controllable in tests.

## 3. Schema design

`src/graphql/schema.ts` is the single source of truth for the server and for GraphQL Code Generator.

| Decision                                                         | Reason                                                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `WorkspacePermissions` returns **capabilities**, not only a role | The UI checks `canPublish`, never `role === "OWNER"`. A new role, or a change to what a role can do, needs no client change.    |
| `content(workspaceId, id)` is scoped to a workspace              | Content is only reachable through the workspace it belongs to. A cross-workspace URL returns `NOT_FOUND`.                       |
| `version` on `Content` with `expectedVersion` on updates         | Optimistic concurrency. A stale edit is rejected with `VERSION_CONFLICT` instead of silently overwriting someone else's change. |
| `idempotencyKey` on publication inputs                           | Makes publish and unpublish safe to retry after an uncertain outcome.                                                           |
| Nullable `thumbnailUrl`                                          | A failing thumbnail service degrades one field (a partial response) instead of failing the whole list.                          |
| Error codes in `extensions.code`                                 | A small, shared contract (`src/graphql/error-codes.ts`) that the client classifies into user-facing behaviour.                  |

## 4. State management

| Kind of state                                                     | Where it lives        | Why                                                                                  |
| ----------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------ |
| Server data (workspaces, permissions, content)                    | Apollo cache          | Normalised, so a mutation result updates every view of that entity at once.          |
| Navigation (workspace, open item) and filters                     | URL                   | Shareable, survives reloads, and switching workspace resets filters by construction. |
| Ephemeral UI (form drafts, publication lifecycle, scenario panel) | React component state | Local to the interaction and discarded with it.                                      |

No global client store is needed. Adding one would create a second copy of server state that could drift from the cache.

Filters are written with `window.history.replaceState`, which Next.js syncs with `useSearchParams`. Typing in the search box therefore does not trigger a server round trip for the route.

## 5. Caching and consistency

**Cache identity**

- `Content` is normalised by `workspaceId` and `id` (`keyFields`), matching how the API addresses content. List rows and the inspector share one record, and records from different workspaces can never merge, even if their ids collide.
- `WorkspacePermissions` is keyed by `workspaceId` (`keyFields`).
- `workspaceContent` is keyed by `workspaceId` and `filter` (`keyArgs`). Each workspace and filter combination has its own entry.
- `Processing` is embedded and merged as a whole.

**Fetch policies**

- Lists and the inspector use `cache-and-network`: show cached data immediately, then revalidate. After the first load, lists use `cache-first` on re-render to avoid redundant requests.
- Workspaces use `cache-first`. They rarely change.
- Permissions use `cache-and-network`, with a 20-second poll, a refetch on tab focus, and a refetch whenever any request returns `FORBIDDEN`.

**Invalidation after mutations**

- Every mutation returns the full `ContentDetail` fragment, so the normalised record updates in place.
- A publish or edit can change which filtered lists an item belongs to (status, title for search). The active `WorkspaceContent` query is refetched after success. Inactive filter combinations revalidate when shown again, because of `cache-and-network`.

**Not optimistic, deliberately.** Publishing is a high-stakes, externally visible action that the server can reject for reasons the client may not know (role changes, processing state). Showing "Published" before the server confirms would display an incorrect state in exactly the failure cases the brief asks about. Edits are also confirmed before closing the form: the user is waiting on a Save button, and a conflict must be shown in place with their draft intact.

## 6. Workspace isolation (Scenario A)

Several independent layers ensure one workspace's data never appears in another:

1. **The URL is the source of truth** for the current workspace. Nothing else stores it.
2. **Cache entries are keyed by workspace.** A late response for Workspace A can only be written to A's entry. The view for B is subscribed to B's entry and never reads A's.
3. **Apollo ties results to variables.** When variables change, `useQuery` reports the new query's state. `previousData` is deliberately not used for display, because that is the usual way stale data leaks across a switch.
4. **Unsubscribing aborts the request.** Leaving a query tears down the link chain, and `HttpLink` aborts the in-flight fetch.
5. **Local UI state is keyed by workspace.** The content browser is remounted per workspace, so drafts and selection cannot carry over.
6. **Defensive filtering.** Components check `workspaceId` on the data they render. This should never discard anything; it exists so a future regression cannot leak data.
7. **Server scoping.** Content is only resolvable through its own workspace.

## 7. Permissions (Task 2 and Scenario B)

- The interface renders from **server-reported capabilities** and fails closed: while permissions are unknown, every gated action is unavailable.
- Frontend checks exist for **experience only**. Every mutation resolver authorises independently. The scenario panel includes a "Bypass client permission guards" switch to demonstrate this.
- If a permission refresh fails, the last confirmed permissions stay in effect, so a transient error doesn't strip the interface. If permissions have never been confirmed, gated actions stay unavailable, with "We couldn't confirm your permissions" and a retry, instead of an indefinite loading state.
- Permission changes are detected without a reload:
  - an `ErrorLink` refetches permissions when any operation returns `FORBIDDEN`
  - permissions are polled every 20 seconds
  - permissions are refetched when the tab regains focus
- When a publish is rejected, the inspector explains why, the role badge updates, and the Publish button becomes disabled with the new reason. Editing stays available to Editors.

## 8. Uncertain mutation outcomes (Scenario C)

A timeout means **we don't know** whether the server applied the change. The publication workflow (`use-publication.ts`) models this explicitly:

```
idle ── click ──▶ pending ──┬── success ─────────────────────────▶ idle (toast)
                            ├── definitive error ─▶ failed (refetch truth if state was stale)
                            └── timeout / network ─▶ verifying
                                                       │ read content from server
                                    ┌──────────────────┼───────────────────────┐
                                status matches     status unchanged       read failed
                                    ▼                  ▼                       ▼
                             idle (confirmed)      not-applied            unconfirmed
                                                 retry (same key)        "Check again"
```

- The `TimeoutLink` fails the operation after 6 seconds (mutations) or 15 seconds (queries) and aborts the request.
- The client **never retries a mutation automatically**. There is no `RetryLink` on mutations.
- While the outcome is unknown, the Publish button is disabled, so a duplicate cannot be sent.
- A retry is offered only after the server confirms the change was not applied. It reuses the **original idempotency key**, so even if the first request reaches the server late, the change is applied once.

Metadata edits use the same principle with a different mechanism. After a timeout or a `VERSION_CONFLICT`, the form reads the latest server copy. If it already matches the draft, the save succeeded. If the version moved, it is a real conflict. Otherwise it is safe to retry.

## 9. Processing (Scenario D)

- The content list and the inspector poll every 2.5 seconds **only while** something they show is processing, and stop as soon as it is ready. Background polls are silent (no loading indicator) and are skipped while the tab is hidden. Because `Content` is normalised, each poll updates both the table row and the inspector.
- The publish rules (`publication-rules.ts`) produce both availability and a human-readable reason, which is linked to the button with `aria-describedby`.
- The server independently rejects publishing with `CONTENT_NOT_READY`.

## 10. Errors

`lib/graphql/errors.ts` reduces Apollo errors to a small set of kinds (`FORBIDDEN`, `VERSION_CONFLICT`, `TIMEOUT`, `NETWORK` and others), and maps each kind to a message. Components branch on the kind, not on error strings.

- **Partial responses:** queries use `errorPolicy: "all"`. Missing thumbnails render as typed placeholders with a non-blocking warning, and the rest of the data stays usable.
- **Failed loads with no data:** an error state with a retry action.
- **Failed refreshes with cached data:** the cached data stays visible, with a warning.

## 11. Accessibility

- Radix primitives provide focus management, keyboard support and ARIA for dialogs, menus, tooltips and toasts.
- Table rows use a real link stretched across the row, so they are reachable with Tab and open with Enter while the table stays semantic.
- Disabled actions explain themselves through `aria-describedby`. Progress uses `role="progressbar"`. Asynchronous outcomes are announced through `aria-live` regions and toasts.
- Visible focus rings, `prefers-reduced-motion` support, and colour tokens tuned for contrast in both themes.

## 12. Testing strategy

Tests target behaviour that would be costly to get wrong, not coverage. Integration tests render real components with the real Apollo client against the real mock server over HTTP, using a harness (`src/test/harness.tsx`) that records requests. Each critical scenario is asserted from the user's point of view (what is shown) and the system's point of view (what the server holds, and how many requests were sent with which idempotency keys).

## 13. What I would do next

- Cursor-based pagination with a `merge` field policy, and list virtualisation for large workspaces.
- GraphQL subscriptions for permission and processing updates, replacing polling.
- Persist in-flight publication state per content item, so it survives closing the inspector and can be shown in list rows.
- Playwright end-to-end tests for the four scenarios in CI.
- An unsaved-changes guard on the editor.
