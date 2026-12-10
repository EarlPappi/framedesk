import { ContentDetailSheet } from "@/features/content/detail/content-detail-sheet";

export default async function ContentDetailPage({
  params,
}: PageProps<"/w/[workspaceId]/content/[contentId]">) {
  const { workspaceId, contentId } = await params;
  return <ContentDetailSheet key={contentId} workspaceId={workspaceId} contentId={contentId} />;
}
