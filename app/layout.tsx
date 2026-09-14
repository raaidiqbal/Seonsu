import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seonsu — Return with proof",
  description: "A structured return-to-sport recovery companion for recreational athletes.",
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
