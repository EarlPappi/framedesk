import type { ContentRecord, ProcessingJob, Role, WorkspaceRecord } from "./model";

export const WORKSPACE_IDS = {
  northwind: "ws_northwind",
  harbor: "ws_harbor",
} as const;

export const SEED_WORKSPACES: WorkspaceRecord[] = [
  { id: WORKSPACE_IDS.northwind, name: "Northwind Studios", slug: "northwind" },
  { id: WORKSPACE_IDS.harbor, name: "Harbor Media", slug: "harbor" },
];

export const SEED_ROLES: Record<string, Role> = {
  [WORKSPACE_IDS.northwind]: "OWNER",
  [WORKSPACE_IDS.harbor]: "EDITOR",
};

/** Well-known content ids referenced by scenarios, tests and documentation. */
export const CONTENT_IDS = {
  /** Draft, ready to publish. Used for permission and timeout scenarios. */
  lookbook: "cnt_nw_lookbook",
  /** Long-running video encode. Used for the processing scenario. */
  interviewRawCut: "cnt_nw_interview",
  /** Short video encode that completes shortly after start-up. */
  timelapse: "cnt_nw_timelapse",
  /** Published video. */
  coastalTrailer: "cnt_nw_trailer",
  /** Harbor Media draft, ready to publish. */
  fishingFleet: "cnt_hb_fleet",
} as const;

const MINUTE = 60_000;

/**
 * Builds a deterministic SVG thumbnail so the mock has no network
 * dependency on an image host.
 */
function thumbnail(hueA: number, hueB: number, pattern: "waves" | "grid" | "rings"): string {
  const shapes = {
    waves:
      '<path d="M0 120 C80 80 160 160 240 120 S400 80 480 120 V270 H0Z" fill="#fff" fill-opacity=".12"/><path d="M0 170 C80 130 160 210 240 170 S400 130 480 170 V270 H0Z" fill="#fff" fill-opacity=".1"/>',
    grid:
      '<g stroke="#fff" stroke-opacity=".14">' +
      Array.from({ length: 12 }, (_, i) => `<path d="M${i * 40} 0V270M0 ${i * 40}H480"/>`).join(
        "",
      ) +
      "</g>",
    rings:
      '<g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2"><circle cx="360" cy="80" r="60"/><circle cx="360" cy="80" r="110"/><circle cx="360" cy="80" r="160"/></g>',
  } as const;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hueA} 62% 46%)"/>` +
    `<stop offset="1" stop-color="hsl(${hueB} 58% 24%)"/>` +
    `</linearGradient></defs><rect width="480" height="270" fill="url(#g)"/>` +
    shapes[pattern] +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function running(now: number, elapsedMs: number, durationMs: number): ProcessingJob {
  return { kind: "running", startedAt: now - elapsedMs, durationMs };
}

type SeedItem = Omit<ContentRecord, "version" | "createdAt"> & { createdAt?: string };

export function createSeedContent(now: number): ContentRecord[] {
  const items: SeedItem[] = [
    // Northwind Studios
    {
      id: CONTENT_IDS.coastalTrailer,
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Behind the Lens: Coastal Documentary Trailer",
      description:
        "Official trailer for the six-part coastal documentary series, cut for web and social distribution.",
      thumbnailUrl: thumbnail(195, 230, "waves"),
      type: "VIDEO",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 142,
      tags: ["documentary", "trailer"],
      author: "Ada Okafor",
      updatedAt: "2026-12-08T16:42:00.000Z",
      publishedAt: "2026-12-08T17:00:00.000Z",
    },
    {
      id: CONTENT_IDS.interviewRawCut,
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Q4 Creator Spotlight: Interview Raw Cut",
      description:
        "Full-length interview footage from the Q4 creator spotlight. Encoding the 4K master for distribution.",
      thumbnailUrl: thumbnail(14, 340, "rings"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "PRIVATE",
      processing: running(now, 4 * MINUTE, 30 * MINUTE),
      durationSeconds: 2710,
      tags: ["interview", "creator-spotlight"],
      author: "Ada Okafor",
      updatedAt: "2026-12-10T08:15:00.000Z",
      publishedAt: null,
    },
    {
      id: CONTENT_IDS.timelapse,
      workspaceId: WORKSPACE_IDS.northwind,
      title: "City Nights Timelapse",
      description: "Four-hour timelapse of the harbour skyline, compressed to ninety seconds.",
      thumbnailUrl: thumbnail(262, 290, "grid"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "UNLISTED",
      processing: running(now, 10_000, 45_000),
      durationSeconds: 90,
      tags: ["timelapse", "b-roll"],
      author: "Tomás Reyes",
      updatedAt: "2026-12-10T09:02:00.000Z",
      publishedAt: null,
    },
    {
      id: CONTENT_IDS.lookbook,
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Winter Collection Lookbook",
      description: "Twenty-four frame lookbook for the winter apparel campaign.",
      thumbnailUrl: thumbnail(28, 8, "rings"),
      type: "IMAGE",
      status: "DRAFT",
      visibility: "PRIVATE",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["campaign", "fashion"],
      author: "Mei Chen",
      updatedAt: "2026-12-09T14:30:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_nw_lowlight",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Field Notes: Shooting in Low Light",
      description: "A practical guide to exposure, noise and lens choice for night shoots.",
      thumbnailUrl: thumbnail(220, 250, "grid"),
      type: "ARTICLE",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["guide", "cinematography"],
      author: "Tomás Reyes",
      updatedAt: "2026-12-04T10:12:00.000Z",
      publishedAt: "2026-12-04T11:00:00.000Z",
    },
    {
      id: "cnt_nw_editbay42",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "The Edit Bay Podcast, Episode 42",
      description: "Colourists on grading for HDR and SDR deliverables from a single timeline.",
      thumbnailUrl: thumbnail(150, 180, "waves"),
      type: "PODCAST",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 3480,
      tags: ["podcast", "post-production"],
      author: "Mei Chen",
      updatedAt: "2026-12-02T07:45:00.000Z",
      publishedAt: "2026-12-02T08:00:00.000Z",
    },
    {
      id: "cnt_nw_drone",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Drone Footage Masterclass",
      description: "Planning, flying and grading aerial footage for broadcast.",
      thumbnailUrl: thumbnail(176, 210, "rings"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 1324,
      tags: ["masterclass", "aerial"],
      author: "Tomás Reyes",
      updatedAt: "2026-12-07T13:20:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_nw_archive",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Archive Restoration Reel",
      description: "Restored 16mm archive footage. The source file failed integrity checks.",
      thumbnailUrl: thumbnail(40, 20, "grid"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "PRIVATE",
      processing: { kind: "failed" },
      durationSeconds: 615,
      tags: ["archive"],
      author: "Ada Okafor",
      updatedAt: "2026-12-06T09:05:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_nw_brand",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Brand Guidelines 2027",
      description: "Updated typography, colour and logo usage rules for the 2027 refresh.",
      thumbnailUrl: thumbnail(300, 270, "waves"),
      type: "ARTICLE",
      status: "DRAFT",
      visibility: "UNLISTED",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["brand", "internal"],
      author: "Mei Chen",
      updatedAt: "2026-12-05T15:40:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_nw_festival",
      workspaceId: WORKSPACE_IDS.northwind,
      title: "Festival Recap: Day One",
      description: "Selected stills from the opening day of the coastal film festival.",
      thumbnailUrl: thumbnail(345, 15, "rings"),
      type: "IMAGE",
      status: "PUBLISHED",
      visibility: "UNLISTED",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["festival", "stills"],
      author: "Ada Okafor",
      updatedAt: "2026-11-29T19:10:00.000Z",
      publishedAt: "2026-11-29T20:00:00.000Z",
    },

    // Harbor Media
    {
      id: "cnt_hb_briefing",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Morning Briefing: 10 December",
      description: "The day's top stories in under five minutes.",
      thumbnailUrl: thumbnail(205, 225, "grid"),
      type: "VIDEO",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 287,
      tags: ["news", "daily"],
      author: "Jonah Whitfield",
      updatedAt: "2026-12-10T06:30:00.000Z",
      publishedAt: "2026-12-10T06:45:00.000Z",
    },
    {
      id: "cnt_hb_markets",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Harbor Weekly: Markets in Focus",
      description: "Analysts discuss shipping rates and what they signal for the new year.",
      thumbnailUrl: thumbnail(132, 165, "waves"),
      type: "PODCAST",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 2295,
      tags: ["podcast", "markets"],
      author: "Priya Natarajan",
      updatedAt: "2026-12-06T12:00:00.000Z",
      publishedAt: "2026-12-06T12:30:00.000Z",
    },
    {
      id: "cnt_hb_port",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Port Expansion Explainer",
      description: "Animated explainer on the three-phase port expansion plan.",
      thumbnailUrl: thumbnail(190, 160, "rings"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "PRIVATE",
      processing: { kind: "queued" },
      durationSeconds: 410,
      tags: ["explainer", "infrastructure"],
      author: "Jonah Whitfield",
      updatedAt: "2026-12-10T07:55:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_hb_election",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Election Night Live Blog",
      description: "Rolling coverage and results from the regional election.",
      thumbnailUrl: thumbnail(0, 330, "grid"),
      type: "ARTICLE",
      status: "PUBLISHED",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["politics", "live"],
      author: "Priya Natarajan",
      updatedAt: "2026-12-01T23:58:00.000Z",
      publishedAt: "2026-11-30T18:00:00.000Z",
    },
    {
      id: CONTENT_IDS.fishingFleet,
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Photo Essay: The Fishing Fleet",
      description: "A dawn-to-dusk portrait of the last family-run trawlers in the harbour.",
      thumbnailUrl: thumbnail(210, 30, "waves"),
      type: "IMAGE",
      status: "DRAFT",
      visibility: "PRIVATE",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["photo-essay", "community"],
      author: "Lena Brandt",
      updatedAt: "2026-12-09T17:25:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_hb_harbourmaster",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Interview: The Harbour Master",
      description: "Thirty years of tides, storms and shipping on the north quay.",
      thumbnailUrl: thumbnail(240, 200, "rings"),
      type: "VIDEO",
      status: "DRAFT",
      visibility: "PUBLIC",
      processing: { kind: "ready" },
      durationSeconds: 1105,
      tags: ["interview", "community"],
      author: "Lena Brandt",
      updatedAt: "2026-12-08T11:40:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_hb_climate",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Climate Desk Newsletter #18",
      description: "Sea-level monitoring, coastal flood defences and the winter outlook.",
      thumbnailUrl: thumbnail(100, 140, "grid"),
      type: "ARTICLE",
      status: "DRAFT",
      visibility: "UNLISTED",
      processing: { kind: "ready" },
      durationSeconds: null,
      tags: ["newsletter", "climate"],
      author: "Priya Natarajan",
      updatedAt: "2026-12-03T09:15:00.000Z",
      publishedAt: null,
    },
    {
      id: "cnt_hb_sports",
      workspaceId: WORKSPACE_IDS.harbor,
      title: "Weekend Sports Highlights",
      description: "Goals, finishes and the best of the weekend's local fixtures.",
      thumbnailUrl: thumbnail(355, 25, "waves"),
      type: "VIDEO",
      status: "PUBLISHED",
      visibility: "UNLISTED",
      processing: { kind: "ready" },
      durationSeconds: 512,
      tags: ["sport", "highlights"],
      author: "Jonah Whitfield",
      updatedAt: "2026-12-07T21:00:00.000Z",
      publishedAt: "2026-12-07T21:30:00.000Z",
    },
  ];

  return items.map((item) => ({
    ...item,
    createdAt: item.createdAt ?? item.updatedAt,
    version: 1,
  }));
}
