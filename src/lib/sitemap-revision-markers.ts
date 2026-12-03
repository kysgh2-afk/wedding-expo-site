import { fingerprint, reconcileRevisions, type RevisionState } from "@/lib/sitemap-revisions";

export const REVISION_PREFIX = "seo/sitemap-revision-markers/v1/";
type Marker = { pathname: string; uploadedAt: Date };

// Private object reads currently reject the deployment's OIDC identity, while
// authenticated list/put work. Keep only hashes and dates in immutable names,
// so revision tracking needs no private delivery read or secret-token change.
export function planRevisionMarkers(
  fingerprints: Record<string, string>,
  blobs: Marker[],
  observedAt: string,
) {
  const latest = new Map<string, Marker & { hash: string; modified?: string }>();
  for (const blob of blobs) {
    if (!blob.pathname.startsWith(REVISION_PREFIX)) continue;
    const match = blob.pathname.slice(REVISION_PREFIX.length)
      .match(/^([a-f0-9]{64})\/([a-f0-9]{64})\/([bc])-(\d{4}-\d{2}-\d{2})-[a-f0-9]{64}\.txt$/);
    if (!match) continue;
    const old = latest.get(match[1]);
    if (!old || blob.uploadedAt > old.uploadedAt ||
      (+blob.uploadedAt === +old.uploadedAt && blob.pathname > old.pathname)) {
      latest.set(match[1], { ...blob, hash: match[2], modified: match[3] === "c" ? match[4] : undefined });
    }
  }
  const previous: RevisionState = { version: 1, pages: {} };
  for (const path of Object.keys(fingerprints)) {
    const old = latest.get(fingerprint(path));
    if (old) previous.pages[path] = { fingerprint: old.hash, lastModified: old.modified };
  }
  const day = observedAt.slice(0, 10);
  const next = reconcileRevisions(previous, fingerprints, day);
  const writes = Object.entries(next.pages).flatMap(([path, revision]) => {
    const pageHash = fingerprint(path);
    const old = latest.get(pageHash);
    if (old?.hash === revision.fingerprint) return [];
    const marker = old ? "c" : "b";
    const transition = fingerprint(old?.pathname ?? "baseline");
    return [REVISION_PREFIX + pageHash + "/" + revision.fingerprint + "/" +
      marker + "-" + day + "-" + transition + ".txt"];
  });
  return {
    writes,
    dates: Object.fromEntries(Object.entries(next.pages).map(([path, revision]) => [path, revision.lastModified])),
  };
}
