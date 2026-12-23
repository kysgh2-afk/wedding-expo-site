import type { MetadataRoute } from "next";
import { LEGAL_PAGES } from "@/lib/legal";
import { ALL_REGION_PAGES, getSiteUrl } from "@/lib/regions";
import { ALL_COST_PAGES } from "@/lib/wedding-cost";
import { SEO_POPULAR } from "@/lib/popular";
import { getPublishedContent } from "@/lib/content-store";
import { getAllExpos } from "@/lib/expo-store";
import { getPopularExpos } from "@/lib/expos";
import { fingerprint, scheduleFingerprints } from "@/lib/sitemap-revisions";
import { getSitemapRevisionDates } from "@/lib/sitemap-revision-store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [content, expos, popular] = await Promise.all([
    getPublishedContent(), getAllExpos(), getPopularExpos(),
  ]);
  const fingerprints = scheduleFingerprints(expos);
  fingerprints["/content"] = fingerprint(content.map((item) => ({
    slug: item.slug, title: item.title, excerpt: item.excerpt,
    cover: item.coverImageUrl, category: item.category, publishedAt: item.publishedAt,
  })));
  // Do not treat a transient click-storage outage as a ranking content change.
  if (popular.status !== "unavailable") {
    fingerprints[SEO_POPULAR.path] = fingerprint(popular.expos.map((expo) => ({
      id: expo.id, title: expo.title, location: expo.location, imageUrl: expo.imageUrl,
      linkUrl: expo.linkUrl, start: expo.isWeeklyWeekend ? null : expo.startDate,
      end: expo.isWeeklyWeekend ? null : expo.endDate, status: expo.status,
    })));
  }
  const modified = await getSitemapRevisionDates(fingerprints);

  return [
    { url: siteUrl + "/wedding-hall/map", changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/content/gift-calculator`, changeFrequency: "monthly", priority: 0.8 },
    {
      url: siteUrl,
      lastModified: modified["/"],
      changeFrequency: "daily",
      priority: 1,
    },
    ...ALL_REGION_PAGES.map((page) => ({
      url: `${siteUrl}${page.path}`,
      lastModified: modified[page.path],
      changeFrequency: "daily" as const,
      priority:
        page.path.includes("/metropolitan/") ||
        page.path.includes("/gyeonggi/") ||
        page.path.match(/\/local\/[^/]+\/[^/]+/)
          ? 0.9
          : 0.95,
    })),
    ...LEGAL_PAGES.map((page) => ({
      url: `${siteUrl}${page.path}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    ...ALL_COST_PAGES.map((page) => ({
      url: `${siteUrl}${page.path}`,
      changeFrequency: "monthly" as const,
      priority: page.path === "/cost" ? 0.85 : 0.8,
    })),
    {
      url: `${siteUrl}${SEO_POPULAR.path}`,
      lastModified: modified[SEO_POPULAR.path],
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    {
      url: `${siteUrl}/content`,
      lastModified: modified["/content"],
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...content.map((item) => ({
      url: `${siteUrl}/content/${encodeURIComponent(item.slug)}`,
      lastModified: item.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
