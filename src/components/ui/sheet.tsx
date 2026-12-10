"use client";

import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /**
   * A non-modal sheet leaves the rest of the page interactive and stays open
   * on outside clicks. Escape and the close button still dismiss it.
   */
  modal?: boolean;
}

/** A side panel built on an accessible dialog. Full screen on small viewports. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  modal = true,
}: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={modal}>
      <Dialog.Portal>
        {modal && (
          <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] dark:bg-black/50" />
        )}
        <Dialog.Content
          onInteractOutside={modal ? undefined : (event) => event.preventDefault()}
          className={cn(
            "animate-slide-in-right bg-surface shadow-overlay fixed inset-y-0 right-0 z-50 flex w-full flex-col outline-none",
            "sm:border-border sm:inset-y-2 sm:right-2 sm:w-[min(560px,calc(100vw-1rem))] sm:rounded-2xl sm:border",
            className,
          )}
        >
          <div className="border-border flex items-start gap-3 border-b px-5 py-4">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate text-[15px] font-semibold">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="text-muted-foreground mt-0.5 truncate text-[13px]">
                  {description}
                </Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">Content details</Dialog.Description>
              )}
            </div>
            <Dialog.Close
              className="text-muted-foreground hover:bg-surface-hover hover:text-foreground -mr-1.5 inline-flex size-8 items-center justify-center rounded-md transition-colors"
              aria-label="Close"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
