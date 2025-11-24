"use client";
import React from "react";
import { ToastProvider } from "./components/Toast";

export default function ToastProviderClient({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
