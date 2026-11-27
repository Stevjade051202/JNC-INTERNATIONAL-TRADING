import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
export const metadata: Metadata = { title: "JNC International Trading | Trading & Supply", description: "Explore products and request a quotation from JNC International Trading." };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><Header/><main>{children}</main><Footer/></body></html>;
}