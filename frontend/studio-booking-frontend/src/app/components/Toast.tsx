"use client";
import React, { createContext, useContext, useState } from "react";

type ToastItem = { id: string; message: string; type?: "info" | "success" | "error" };
const ToastContext = createContext<{ push: (msg: string, type?: ToastItem["type"]) => void } | undefined>(undefined);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  function push(message: string, type: ToastItem["type"] = "info") {
    const id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
    const t: ToastItem = { id, message, type };
    setToasts((s) => [...s, t]);
    // auto remove
    setTimeout(() => setToasts((s) => s.filter((x) => x.id !== id)), 4000);
  }

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`max-w-sm w-full px-3 py-2 rounded shadow-sm text-sm ${
              t.type === "error" ? "bg-red-600 text-white" : t.type === "success" ? "bg-green-600 text-white" : "bg-gray-800 text-white"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}