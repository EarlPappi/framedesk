import { Spinner } from "@/components/ui/spinner";
import { Logo } from "@/components/logo";

export function BootScreen({ error }: { error: string | null }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo />
      {error ? (
        <div role="alert" className="text-muted-foreground max-w-sm text-sm">
          <p className="text-foreground font-medium">FrameDesk could not start.</p>
          <p className="mt-1">{error}</p>
          <p className="mt-1">
            The demo backend needs service worker support, which private browsing can disable.
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground flex items-center gap-2 text-sm" role="status">
          <Spinner className="size-3.5" />
          Starting workspace…
        </p>
      )}
    </main>
  );
}
