"use client";

import { Toast } from "radix-ui";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type ToastTone = "success" | "danger" | "info";

interface ToastMessage {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

type ShowToast = (message: Omit<ToastMessage, "id">) => void;

const ToastContext = createContext<ShowToast | null>(null);

const ICONS = { success: CheckCircle2, danger: CircleAlert, info: Info } as const;
const ICON_COLORS = {
  success: "text-success-foreground",
  danger: "text-danger-foreground",
  info: "text-info-foreground",
} as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((message) => {
    nextId.current += 1;
    const id = nextId.current;
    setMessages((current) => [...current.slice(-2), { ...message, id }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={show}>
      <Toast.Provider swipeDirection="right" duration={5000}>
        {children}
        {messages.map((message) => {
          const Icon = ICONS[message.tone];
          return (
            <Toast.Root
              key={message.id}
              type={message.tone === "danger" ? "foreground" : "background"}
              onOpenChange={(open) => !open && dismiss(message.id)}
              className="animate-slide-in-right border-border bg-surface shadow-overlay flex items-start gap-3 rounded-xl border p-3.5 data-[swipe=end]:animate-none data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)]"
            >
              <Icon
                aria-hidden="true"
                className={cn("mt-0.5 size-4 shrink-0", ICON_COLORS[message.tone])}
              />
              <div className="min-w-0 flex-1">
                <Toast.Title className="text-sm font-medium">{message.title}</Toast.Title>
                {message.description && (
                  <Toast.Description className="text-muted-foreground mt-0.5 text-[13px]">
                    {message.description}
                  </Toast.Description>
                )}
              </div>
              <Toast.Close
                aria-label="Dismiss"
                className="text-muted-foreground hover:text-foreground -m-1 inline-flex size-6 items-center justify-center rounded"
              >
                <X className="size-3.5" />
              </Toast.Close>
            </Toast.Root>
          );
        })}
        <Toast.Viewport className="fixed right-0 bottom-0 z-[60] flex w-full max-w-sm flex-col gap-2 p-4 outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used within a ToastProvider");
  return useMemo(() => show, [show]);
}
