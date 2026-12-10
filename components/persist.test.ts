import { afterEach, describe, expect, it } from "vitest";
import { DRAFT_TTL_MS, draftToRestore, load, loadPageValue, pageKeyOf, save, savePageValue, withPageValue } from "@/components/persist";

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

describe("persist", () => {
  it("round-trips values and removes on undefined", () => {
    stubStorage();
    save("draft", { from: "", text: "부산 해" });
    expect(load("draft")).toEqual({ from: "", text: "부산 해" });
    save("draft", undefined);
    expect(load("draft")).toBeUndefined();
  });

  it("does nothing when storage is unavailable or full", () => {
    expect(load("x")).toBeUndefined();
    expect(() => save("x", 1)).not.toThrow();
    stubStorage();
    localStorage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(() => savePageValue("scroll", "/a", 10)).not.toThrow();
  });

  it("keeps per-page values and drops the least recently used past the limit", () => {
    let map: Record<string, number> = {};
    map = withPageValue(map, "/a", 1, 2);
    map = withPageValue(map, "/b", 2, 2);
    map = withPageValue(map, "/a", 3, 2);
    map = withPageValue(map, "/c", 4, 2);
    expect(map).toEqual({ "/a": 3, "/c": 4 });

    stubStorage();
    savePageValue("show-more", "/regions/busan:list", 24);
    expect(loadPageValue("show-more", "/regions/busan:list")).toBe(24);
    expect(loadPageValue("show-more", "/missing")).toBeUndefined();
  });

  it("restores a fresh draft only on the screen it was typed on", () => {
    const now = 1_000_000_000;
    const at = (from: string, text: string, savedAt = now) => ({ from, text, savedAt });
    expect(draftToRestore(at("", "한옥"), "", now)).toBe("한옥");
    expect(draftToRestore(at("부산", "부산 바"), "부산", now)).toBe("부산 바");
    expect(draftToRestore(at("부산", "부산 바"), "제주", now)).toBeUndefined();
    expect(draftToRestore(at("부산", "부산"), "부산", now)).toBeUndefined();
    expect(draftToRestore(undefined, "", now)).toBeUndefined();
    expect(draftToRestore(at("", "한옥", now - DRAFT_TTL_MS - 1), "", now)).toBeUndefined();
    expect(draftToRestore({ from: "", text: { a: 1 }, savedAt: now } as never, "", now)).toBeUndefined();
  });

  it("never keeps the search query in page keys", () => {
    expect(pageKeyOf("/search", "?q=%EB%B9%84%EB%B0%80")).toBe("/search");
    expect(pageKeyOf("/regions/busan", "")).toBe("/regions/busan");
    expect(pageKeyOf("/events", "?q=x&page=2")).toBe("/events?page=2");
  });
});
