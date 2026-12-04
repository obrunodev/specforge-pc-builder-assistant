"use client";

import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useState } from "react";
import { IconButton } from "./Button";
import { cn } from "./cn";

export type ToastTone = "success" | "warning" | "danger" | "info";

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toastIcons: Record<ToastTone, { Icon: typeof Info; color: string }> = {
  success: { Icon: CheckCircle2, color: "text-status-success" },
  warning: { Icon: AlertTriangle, color: "text-status-warning" },
  danger: { Icon: AlertOctagon, color: "text-status-danger" },
  info: { Icon: Info, color: "text-status-info" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast],
  );

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div
        role="region"
        aria-label="Notificações"
        className="pointer-events-none fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {items.map((item) => {
          const { Icon, color } = toastIcons[item.tone];
          return (
            <div
              key={item.id}
              role={item.tone === "danger" ? "alert" : "status"}
              aria-live={item.tone === "danger" ? "assertive" : "polite"}
              className="sf-glass-elevated rounded-sf-md pointer-events-auto flex items-start gap-3 p-3.5"
            >
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", color)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-fg-primary text-sm font-semibold">{item.title}</p>
                {item.description && (
                  <p className="text-fg-secondary mt-0.5 text-xs">{item.description}</p>
                )}
              </div>
              <IconButton
                aria-label="Dispensar notificação"
                size="sm"
                onClick={() => dismissToast(item.id)}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
