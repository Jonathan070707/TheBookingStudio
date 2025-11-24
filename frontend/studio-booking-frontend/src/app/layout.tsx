import type { Metadata } from "next";
import "./globals.css";
import React from "react";
import AuthProviderClient from "./AuthProviderClient";
import Header from "./components/Header";
import ToastProviderClient from "./ToastProviderClient";

export const metadata: Metadata = {
  title: "Studio Booking",
  description: "Studio Booking frontend",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {/* Wrap app with ToastProviderClient so useToast() works everywhere */}
        <ToastProviderClient>
          {/* Wrap children with client-side AuthProvider and show Header */}
          <AuthProviderClient>
            <Header />
            {children}
          </AuthProviderClient>
        </ToastProviderClient>
      </body>
    </html>
  );
}
