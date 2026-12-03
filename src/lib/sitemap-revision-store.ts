import { list, put } from "@vercel/blob";
import { createTimedCache } from "@/lib/timed-cache";
import { planRevisionMarkers, REVISION_PREFIX } from "@/lib/sitemap-revision-markers";

const cache = createTimedCache<Record<string, string | undefined>>(300_000);

export function getSitemapRevisionDates(fingerprints: Record<string, string>) {
  return cache.get(async () => {
    try {
      const storeId = process.env.EXPO_CLICKS_STORE_ID?.trim() || process.env.BLOB_STORE_ID?.trim();
      if (!storeId && !process.env.BLOB_READ_WRITE_TOKEN?.trim()) return {};
      const options = storeId ? { storeId } : {};
      const blobs: { pathname: string; uploadedAt: Date }[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ ...options, prefix: REVISION_PREFIX, limit: 1000, cursor });
        blobs.push(...page.blobs);
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      const plan = planRevisionMarkers(fingerprints, blobs, new Date().toISOString());
      // Small immutable markers preserve history across deployments and avoid
      // overwriting another reader's state. Concurrent identical writes dedupe.
      for (let i = 0; i < plan.writes.length; i += 4) {
        await Promise.all(plan.writes.slice(i, i + 4).map(async (pathname) => {
          try {
            await put(pathname, "1", {
              ...options, access: "private", addRandomSuffix: false,
              allowOverwrite: false, contentType: "text/plain",
            });
          } catch (error) {
            if (!(error instanceof Error && /already exists/i.test(error.message))) throw error;
          }
        }));
      }
      if (plan.writes.length) {
        console.info("[sitemap] Revision markers saved:", plan.writes.length);
      }
      return plan.dates;
    } catch (error) {
      console.error("[sitemap] Revision tracking unavailable:", error);
      return {};
    }
  });
}
