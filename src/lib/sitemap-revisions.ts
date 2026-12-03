import { createHash } from "node:crypto";
import type { ExpoRecord } from "@/lib/expo-store";
import { isExpoCurrent } from "@/lib/expo-calendar.mjs";
import { ALL_REGION_PAGES, SEO_HOME, type GyeonggiArea } from "@/lib/regions";
import type { LocalSubregion } from "@/lib/constants";
import { filterGyeonggiExposByArea } from "@/lib/gyeonggi-area-filter";
import { filterLocalExposByCity } from "@/lib/local-city-filter";

export type PageRevision = { fingerprint: string; lastModified?: string };
export type RevisionState = { version: 1; pages: Record<string, PageRevision> };

export function fingerprint(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

// Ignore collection timestamps, invisible click totals, and synthetic dates for
// recurring weekend events. Compare actual card content, not scrape metadata.
export function scheduleFingerprints(expos: ExpoRecord[], now = new Date()) {
  const visible = expos.filter((expo) => expo.isPublished && isExpoCurrent(expo.endDate, now));
  return Object.fromEntries([SEO_HOME, ...ALL_REGION_PAGES].map((page) => {
    const config: { regionGroup: string; regionSub?: string } | undefined =
      "filter" in page ? page.filter as { regionGroup: string; regionSub?: string } : undefined;
    let selected = visible.filter((expo) =>
      (!config || expo.regionGroup === config.regionGroup) &&
      (!config?.regionSub || expo.regionSub === config.regionSub));
    const segments = page.path.split("/");
    if (segments[1] === "gyeonggi" && segments[2]) {
      selected = filterGyeonggiExposByArea(selected, segments[2] as GyeonggiArea);
    }
    if (segments[1] === "local" && segments[3]) {
      selected = filterLocalExposByCity(selected, segments[2] as LocalSubregion, segments[3]);
    }
    const cards = selected.sort((a, b) => a.id.localeCompare(b.id)).map((expo) => ({
      id: expo.id, title: expo.title, location: expo.location,
      regionLabel: expo.regionLabel, status: expo.status,
      imageUrl: expo.imageUrl, linkUrl: expo.linkUrl, tags: expo.tags,
      weekly: expo.isWeeklyWeekend,
      start: expo.isWeeklyWeekend ? null : expo.startDate.toISOString(),
      end: expo.isWeeklyWeekend ? null : expo.endDate.toISOString(),
    }));
    return [page.path, fingerprint({ page, cards })];
  }));
}

export function reconcileRevisions(
  previous: RevisionState | undefined,
  fingerprints: Record<string, string>,
  observedAt: string,
): RevisionState {
  return { version: 1, pages: { ...previous?.pages, ...Object.fromEntries(Object.entries(fingerprints).map(([path, hash]) => {
    const old = previous?.pages[path];
    // With no historical evidence establish a baseline, not an invented date.
    return [path, old?.fingerprint === hash ? old : {
      fingerprint: hash,
      ...(old ? { lastModified: observedAt } : {}),
    }];
  })) } };
}
