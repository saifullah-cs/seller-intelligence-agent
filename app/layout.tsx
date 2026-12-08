
import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "./components/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "SellerIntel | Etsy Seller Intelligence",
    template: "%s | SellerIntel",
  },
  description:
    "Research Etsy products, keywords, listings, and competitors using marketplace data.",
  applicationName: "SellerIntel",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
