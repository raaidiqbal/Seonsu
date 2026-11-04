import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seonsu — Structured recovery for athletes",
  description: "A clear, evidence-informed path from rehab exercises back to your sport.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
