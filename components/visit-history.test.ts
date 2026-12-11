import { afterEach, describe, expect, it } from "vitest";
import {
  MIN_REGION_VISITS, VISIT_LIMIT, VISIT_TTL_MS, type Visit,
  clearVisits, koreaDateKey, liveVisits, loadVisits, recordVisit, restoreVisits, topRegion, withVisit,
} from "@/components/visit-history";

function stubStorage() {
  const data = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  } as Storage;
  return data;
}

afterEach(() => {
  // @ts-expect-error 테스트마다 저장소를 지운다.
  delete globalThis.localStorage;
});

const NOW = Date.UTC(2026, 11, 8, 3); // 2026-12-08 12:00 KST
const visit = (id: string, extra: Partial<Visit> = {}): Visit => ({ id, title: id, regionSlug: "busan", regionName: "부산", at: NOW, ...extra });

describe("visit history", () => {
  it("moves a revisited place to the front and caps the list", () => {
    let list: Visit[] = [];
    for (let i = 0; i < VISIT_LIMIT + 5; i++) list = withVisit(list, visit("p" + i));
    expect(list).toHaveLength(VISIT_LIMIT);
    expect(list[0].id).toBe("p" + (VISIT_LIMIT + 4));
    list = withVisit(list, visit("p10"));
    expect(list[0].id).toBe("p10");
    expect(list.filter((entry) => entry.id === "p10")).toHaveLength(1);
  });

  it("drops expired records, ended events and malformed entries", () => {
    expect(koreaDateKey(NOW)).toBe("20261208");
    const list = [
      visit("fresh"),
      visit("old", { at: NOW - VISIT_TTL_MS - 1 }),
      visit("ended", { eventEnd: "20261207" }),
      visit("today", { eventEnd: "20261208" }),
      visit("future", { at: NOW + 365 * 86400000 }),
      { id: 3 },
      null,
    ];
    expect(liveVisits(list, NOW).map((entry) => entry.id)).toEqual(["fresh", "today"]);
    expect(liveVisits("garbage", NOW)).toEqual([]);
  });

  it("names a region only after enough visits, preferring the more recent on ties", () => {
    const seoul = { regionSlug: "seoul", regionName: "서울" };
    const few = Array.from({ length: MIN_REGION_VISITS - 1 }, (_, i) => visit("b" + i));
    expect(topRegion(few)).toBeUndefined();
    const tie = [
      ...Array.from({ length: MIN_REGION_VISITS }, (_, i) => visit("s" + i, seoul)),
      ...Array.from({ length: MIN_REGION_VISITS }, (_, i) => visit("b" + i)),
    ];
    expect(topRegion(tie)).toEqual({ slug: "seoul", name: "서울", count: MIN_REGION_VISITS });
  });

  it("records, reloads and clears through storage", () => {
    const data = stubStorage();
    recordVisit({ id: "a", title: "A", regionSlug: "busan", regionName: "부산" }, NOW);
    recordVisit({ id: "b", title: "B", regionSlug: "busan", regionName: "부산" }, NOW + 1);
    expect(loadVisits(NOW + 2).map((entry) => entry.id)).toEqual(["b", "a"]);
    clearVisits();
    expect(data.size).toBe(0);
    expect(loadVisits(NOW)).toEqual([]);
  });

  it("brings back exactly what was cleared when undone", () => {
    stubStorage();
    recordVisit(visit("a"), NOW);
    recordVisit(visit("b"), NOW + 1000);
    const before = loadVisits(NOW + 2000);
    clearVisits();
    expect(loadVisits(NOW + 2000)).toEqual([]);
    restoreVisits(before, NOW + 2000);
    expect(loadVisits(NOW + 2000)).toEqual(before);
  });

  it("keeps a place seen in another tab after the clear when undoing", () => {
    stubStorage();
    recordVisit(visit("a"), NOW);
    const before = loadVisits(NOW + 1000);
    clearVisits();
    recordVisit(visit("c"), NOW + 2000);
    expect(restoreVisits(before, NOW + 3000).map((entry) => entry.id)).toEqual(["c", "a"]);
    expect(loadVisits(NOW + 3000).map((entry) => entry.id)).toEqual(["c", "a"]);
  });

  it("prunes expired records from storage and rejects unsafe values", () => {
    const data = stubStorage();
    localStorage.setItem("polpol:visits", JSON.stringify([
      visit("old", { at: NOW - VISIT_TTL_MS - 1 }),
      visit("../x"),
      visit("pixel", { imageUrl: "https://example.com/x.gif" }),
      visit("bad-type", { themeName: {} as unknown as string }),
      visit("ok", { imageUrl: "http://tong.visitkorea.or.kr/a.jpg" }),
    ]));
    expect(loadVisits(NOW).map((entry) => entry.id)).toEqual(["ok"]);
    expect(JSON.parse(data.get("polpol:visits") ?? "[]")).toHaveLength(1);
    localStorage.setItem("polpol:visits", JSON.stringify([visit("old", { at: NOW - VISIT_TTL_MS - 1 })]));
    loadVisits(NOW);
    expect(data.has("polpol:visits")).toBe(false);
  });

  it("does nothing when storage is unavailable", () => {
    expect(() => recordVisit({ id: "a", title: "A", regionSlug: "", regionName: "" }, NOW)).not.toThrow();
    expect(loadVisits(NOW)).toEqual([]);
  });
});
