# FrameDesk

A content management interface for media teams working across multiple workspaces. Users can browse, search and filter content, inspect and edit metadata, and publish or unpublish content, with permissions enforced per workspace.

The backend is a GraphQL server that runs inside the browser, so the application works without any external infrastructure. It includes reproducible failure scenarios for the behaviours described in the brief.

- **Live preview:** [framedesk-seven.vercel.app](https://framedesk-seven.vercel.app)
- **Architecture and trade-offs:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Reproducing the failure scenarios:** [docs/SCENARIOS.md](docs/SCENARIOS.md)

## Getting started

Requirements: Node.js 22.12 or later and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:8930](http://localhost:8930). The app opens the last workspace you used, or the first one available.

### Scripts

| Command          | Description                                                   |
| ---------------- | ------------------------------------------------------------- |
| `pnpm dev`       | Start the development server on port 8930                     |
| `pnpm build`     | Create a production build                                     |
| `pnpm start`     | Serve the production build on port 8930                       |
| `pnpm test`      | Run the test suite once                                       |
| `pnpm typecheck` | Generate route types and run the TypeScript compiler          |
| `pnpm lint`      | Run ESLint                                                    |
| `pnpm codegen`   | Regenerate GraphQL types after changing the schema or queries |
| `pnpm format`    | Format the codebase with Prettier                             |

CI runs codegen drift checks, lint, type checking, tests and a production build on every push.

## Stack

- **Next.js 16** (App Router) and **React 19**, written in **TypeScript** with strict mode
- **Apollo Client 4** with a normalised cache and a custom link chain for timeouts and permission refresh
- **GraphQL Code Generator** for typed documents generated from the schema
- **MSW** and **graphql-js** for the in-browser GraphQL server
- **Tailwind CSS 4** with design tokens for light and dark themes, and **Radix UI** primitives for accessible dialogs, menus, tooltips and toasts
- **Vitest** and **Testing Library** for tests

## Features

- Two independent workspaces, with the workspace held in the URL (`/w/:workspaceId`)
- Search plus type, status and visibility filters, stored in the URL so they survive reloads and can be shared
- A content inspector at `/w/:workspaceId/content/:contentId` with metadata editing and publication controls
- Owner, Editor and Viewer roles. The interface follows server-reported capabilities, and the server authorises every mutation independently.
- Responsive layouts: a table on larger screens and cards on small ones
- Light and dark themes (light by default)
- Skeleton loading, empty, error and partial-data states throughout

## Project structure

```
src/
  app/                Routes, root layout and providers
  components/         Shared presentation components (ui/ holds the design system primitives)
  features/
    content/          List, filters, inspector, editing and publication workflow
    permissions/      Permission queries, role presentation
    workspaces/       Workspace queries, switcher and shell
    dev-tools/        Scenario controls for the demo backend
  graphql/            Schema (single source of truth), error codes, generated types
  lib/                Apollo client, links, error classification, shared hooks
  mocks/              In-browser GraphQL server: data, resolvers, scenarios
  test/               Test harness and setup
```

Each feature owns its GraphQL operations (`operations.ts`), so queries live next to the components that use them.

## Testing

```bash
pnpm test
```

The integration tests render real components against the real Apollo client and the real mock server over HTTP (intercepted by MSW). They cover:

- **Workspace isolation:** a delayed response from the previous workspace never appears in the current one
- **Permission changes:** a publish rejected after a silent demotion refreshes permissions and updates the interface
- **Uncertain outcomes:** a timed-out publish is confirmed against the server rather than repeated, and a retry reuses the original idempotency key
- **Processing guard:** publishing is unavailable while processing, and the server rejects it even with client guards bypassed
- **Edit conflicts:** a stale edit is detected, the draft is kept, and the user can overwrite deliberately

Unit tests cover publication rules and the mock server's authorisation, idempotency and processing logic.

## Not completed in the timebox

- **Pagination.** Lists return every item in a workspace. The dataset is small, but a real implementation would use cursor-based pagination with a field policy merge.
- **Unsaved changes prompt.** Closing the inspector while editing discards the draft without a warning.
- **Real-time permission updates.** Changes are picked up on the next request, on tab focus, through a 20-second poll, or when a request is rejected. A production version would push them through a subscription.
- **Persistent pending state.** If the inspector is closed while a publish outcome is being confirmed, tracking stops. Reopening reads the current state from the server, so the interface stays correct, but the confirmation message is lost.
- **End-to-end tests.** Browser flows were verified manually. Playwright tests in CI would be the next addition.

## AI-assisted development

AI assistance (Claude Code) was used throughout this project for scaffolding, implementation, tests and documentation. Every change was reviewed, and each failure scenario was verified in the browser and by the automated test suite.
