import type { Metadata } from "next";
import { SEO_HOME, getSiteUrl, SITE_NAME } from "@/lib/regions";
import "./globals.css";
import "./noto-sans-kr.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: SITE_NAME,
  title: {
    default: SEO_HOME.title,
    template: "%s",
  },
  description: SEO_HOME.description,
  keywords: SEO_HOME.keywords,
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": `${getSiteUrl()}/rss.xml`,
    },
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    title: SEO_HOME.title,
    description: SEO_HOME.description,
  },
  robots: { index: true, follow: true },
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.NAVER_SITE_VERIFICATION ? { other: { "naver-site-verification": process.env.NAVER_SITE_VERIFICATION } } : {}),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
