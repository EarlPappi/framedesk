import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "./theme-toggle";

interface AppHeaderProps {
  workspaceSwitcher: ReactNode;
  roleIndicator: ReactNode;
  actions?: ReactNode;
}

export function AppHeader({ workspaceSwitcher, roleIndicator, actions }: AppHeaderProps) {
  return (
    <header className="border-border bg-background/80 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-1 rounded-md" aria-label="FrameDesk home">
          <Logo compact />
        </Link>
        <span aria-hidden="true" className="bg-border mx-1 hidden h-5 w-px sm:block" />
        <nav aria-label="Workspace" className="flex min-w-0 items-center gap-2">
          {workspaceSwitcher}
          {roleIndicator}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {actions}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
