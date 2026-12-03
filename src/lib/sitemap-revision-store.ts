import { get, put } from "@vercel/blob";
import { createTimedCache } from "@/lib/timed-cache";
import { reconcileRevisions, type RevisionState } from "@/lib/sitemap-revisions";

const PATH = "seo/sitemap-revisions/v1/state.json";
const cache = createTimedCache<Record<string, string | undefined>>(300_000);

export function getSitemapRevisionDates(fingerprints: Record<string, string>) {
  return cache.get(async () => {
    try {
      const storeId = process.env.EXPO_CLICKS_STORE_ID?.trim() || process.env.BLOB_STORE_ID?.trim();
      if (!storeId && !process.env.BLOB_READ_WRITE_TOKEN?.trim()) return {};
      const options = storeId ? { storeId } : {};
      for (let attempt = 0; attempt < 3; attempt++) {
        let previous: RevisionState | undefined;
        let etag: string | undefined;
        const result = await get(PATH, { ...options, access: "private", useCache: false });
        if (result) {
          if (result.statusCode !== 200) throw new Error("Cannot read revision snapshot");
          const value = await new Response(result.stream).json();
          if (value.version !== 1 || !value.pages || typeof value.pages !== "object") throw new Error("Invalid revision snapshot");
          previous = value as RevisionState;
          etag = result.blob.etag;
        }
        const next = reconcileRevisions(previous, fingerprints, new Date().toISOString());
        if (JSON.stringify(previous) !== JSON.stringify(next)) {
          try {
            await put(PATH, JSON.stringify(next), {
              ...options, access: "private", addRandomSuffix: false,
              allowOverwrite: Boolean(etag), ifMatch: etag,
              contentType: "application/json", cacheControlMaxAge: 60,
            });
          } catch (error) {
            // Read the winning snapshot before retrying a concurrent change.
            if (attempt < 2 && error instanceof Error &&
              /precondition|already exists/i.test(error.message)) continue;
            throw error;
          }
        }
        return Object.fromEntries(Object.entries(next.pages).map(([path, revision]) => [path, revision.lastModified]));
      }
      return {};
    } catch (error) {
      // An unknown date is safer than stamping a scrape/request time on every URL.
      console.error("[sitemap] Revision tracking unavailable:", error);
      return {};
    }
  });
}
