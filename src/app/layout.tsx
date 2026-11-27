import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JNC International Trading | Trading & Supply",
  description: "Explore products and request a quotation from JNC International Trading.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
