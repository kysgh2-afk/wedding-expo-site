import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/data/expos.generated.json";
import { ALL_REGION_PAGES } from "../src/lib/regions";
import { scheduleFingerprints, reconcileRevisions } from "../src/lib/sitemap-revisions";
import type { ExpoRecord } from "../src/lib/expo-store";
import { planRevisionMarkers } from "../src/lib/sitemap-revision-markers";
import { fingerprint } from "../src/lib/sitemap-revisions";

test("immutable metadata markers survive reloads and deduplicate concurrent observations", () => {
  const hashes = { "/": fingerprint("a") };
  const first = planRevisionMarkers(hashes, [], now.toISOString());
  assert.equal(first.writes.length, 1);
  assert.equal(first.dates["/"], undefined);
  const baseline = first.writes.map(pathname => ({ pathname, uploadedAt: now }));
  assert.equal(planRevisionMarkers(hashes, baseline, "2026-12-04T00:00:00Z").writes.length, 0);
  const changed = planRevisionMarkers({ "/": fingerprint("b") }, baseline, "2026-12-04T00:00:00Z");
  assert.equal(changed.dates["/"], "2026-12-04");
  assert.deepEqual(planRevisionMarkers({ "/": fingerprint("b") }, baseline, "2026-12-04T12:00:00Z").writes, changed.writes);
  const history = [...baseline, ...changed.writes.map(pathname => ({ pathname, uploadedAt: new Date("2026-12-04") }))];
  const reloaded = planRevisionMarkers({ "/": fingerprint("b") }, history.reverse(), "2026-12-05T00:00:00Z");
  assert.equal(reloaded.writes.length, 0);
  assert.equal(reloaded.dates["/"], "2026-12-04");
  const reverted = planRevisionMarkers(hashes, history, "2026-12-05T00:00:00Z");
  assert.equal(reverted.writes.length, 1);
  assert.equal(reverted.dates["/"], "2026-12-05");
});

const now = new Date("2026-12-03T12:00:00+09:00");
const records: ExpoRecord[] = data.expos.map((expo) => ({
  ...expo, startDate: new Date(expo.startDate), endDate: new Date(expo.endDate),
  createdAt: now, updatedAt: now,
}));
test("region titles remain evergreen and paths are unique", () => {
  for (const page of ALL_REGION_PAGES) assert.doesNotMatch(page.title, /20\d{2}/);
  assert.equal(new Set(ALL_REGION_PAGES.map(page => page.path)).size, ALL_REGION_PAGES.length);
});
test("baseline has no invented date; unchanged observations keep dates", () => {
  const first = reconcileRevisions(undefined, { "/": "a" }, now.toISOString());
  assert.equal(first.pages["/"].lastModified, undefined);
  assert.deepEqual(reconcileRevisions(first, { "/": "a" }, "2026-12-04T00:00:00Z"), first);
  const changed = reconcileRevisions(first, { "/": "b" }, now.toISOString());
  assert.equal(changed.pages["/"].lastModified, now.toISOString());
  assert.deepEqual(reconcileRevisions(changed, { "/": "b" }, "2026-12-04T00:00:00Z"), changed);
});
test("unavailable pages retain their previous history", () => {
  const first = reconcileRevisions(undefined, { "/": "a", "/popular": "b" }, now.toISOString());
  assert.deepEqual(reconcileRevisions(first, { "/": "a" }, now.toISOString()), first);
});
test("scrape times, click totals and weekly synthetic dates do not change hashes", () => {
  const modified = records.map(expo => ({
    ...expo, updatedAt: new Date(), createdAt: new Date(), clickCount: 999,
    ...(expo.isWeeklyWeekend ? { startDate: new Date("2026-12-04"), endDate: new Date("2027-12-04") } : {}),
  }));
  assert.deepEqual(scheduleFingerprints(records, now), scheduleFingerprints(modified, now));
  assert.deepEqual(scheduleFingerprints(records, now), scheduleFingerprints([...records].reverse(), now));
});
test("a Suwon change affects its pages, not unrelated cities", () => {
  const baseline = scheduleFingerprints(records, now);
  const changed = scheduleFingerprints([...records, {
    ...records[0], id: "test-suwon", title: "수원 신규 웨딩박람회", location: "경기 수원",
    regionGroup: "gyeonggi", regionSub: "", startDate: now, endDate: new Date("2026-12-31"),
    isPublished: true, isWeeklyWeekend: false,
  }], now);
  for (const path of ["/", "/gyeonggi", "/gyeonggi/suwon"]) assert.notEqual(changed[path], baseline[path]);
  for (const path of ["/seoul", "/gyeonggi/ilsan", "/metropolitan/busan"]) assert.equal(changed[path], baseline[path]);
});
test("expired and unpublished cards are omitted; removal changes the page", () => {
  const expo = { ...records[0], isPublished: true, regionGroup: "seoul",
    endDate: new Date("2026-12-03T23:59:59+09:00") };
  const before = scheduleFingerprints([expo], now);
  const expired = scheduleFingerprints([expo], new Date("2026-12-04T00:00:00+09:00"));
  const empty = scheduleFingerprints([], now);
  assert.notEqual(before["/seoul"], empty["/seoul"]);
  assert.deepEqual(expired, empty);
  assert.deepEqual(scheduleFingerprints([{ ...expo, isPublished: false }], now), empty);
});
