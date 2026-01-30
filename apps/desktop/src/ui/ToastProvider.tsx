import React, { createContext, useCallback, useContext, useState } from "react";

type ToastVariant = "default" | "success" | "destructive";

interface Toast {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<Toast, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = Date.now();
    const fullToast: Toast = { id, ...toast };
    setToasts((current) => [...current, fullToast]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((toast) => {
          const baseClasses =
            "rounded-md border px-4 py-3 shadow-lg text-sm text-card-foreground bg-background/60 backdrop-blur-md";
          const variantClasses =
            toast.variant === "success"
              ? "border-emerald-500/70 bg-emerald-500/15"
              : toast.variant === "destructive"
              ? "border-destructive bg-destructive/15 text-destructive"
              : "border-border/80";

          return (
            <div
              key={toast.id}
              className={`${baseClasses} ${variantClasses}`}
            >
              <div className="font-medium">{toast.title}</div>
              {toast.description && (
                <div className="mt-1 text-xs text-muted-foreground">
                  {toast.description}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

