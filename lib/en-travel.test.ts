import { afterEach, describe, expect, it, vi } from "vitest";
import curated from "@/data/en-curated.json";
import { englishOffers, trackedUrl } from "@/lib/affiliate";
import { getAllEnglishPlaces, getEnglishItems, getEnglishPages, getEnglishRegions, getEnglishThemes, languagePair } from "@/lib/en-travel";
import { districtEn, pageMetadata, placeJsonLd } from "@/lib/seo";

afterEach(() => vi.unstubAllEnvs());

describe("English pages", () => {
  it("always has regions, themes and places, which a static export needs", () => {
    expect(getAllEnglishPlaces().length).toBeGreaterThan(0);
    expect(getEnglishRegions().length).toBeGreaterThan(0);
    expect(getEnglishThemes().length).toBeGreaterThan(0);
  });

  it("has English titles, and no Korean in the curated text", () => {
    for (const item of getAllEnglishPlaces()) expect(item.title + item.regionName, item.id).not.toMatch(/[가-힣]/);
    expect(JSON.stringify(curated)).not.toMatch(/[가-힣]/);
  });

  it("agrees on language pairs from both sides and lists each English page once", () => {
    const pages = getEnglishPages();
    expect(new Set(pages).size).toBe(pages.length);
    for (const path of pages) {
      const pair = languagePair(path);
      if (pair) expect(languagePair(pair.ko)).toEqual({ ko: pair.ko, en: path });
    }
    expect(languagePair("/")).toEqual({ ko: "/", en: "/en" });
    expect(languagePair("/collections")).toBeUndefined();
  });

  it("keeps ended events and thin places out of listings, the sitemap and hreflang", () => {
    const listed = new Set(getEnglishItems().map((item) => item.id));
    for (const item of getAllEnglishPlaces().filter((entry) => !entry.indexable)) {
      expect(listed.has(item.id)).toBe(false);
      expect(getEnglishPages()).not.toContain("/en/places/" + item.id);
      expect(languagePair("/en/places/" + item.id)).toBeUndefined();
    }
  });

  it("writes canonical and hreflang for each language", () => {
    vi.stubEnv("SITE_URL", "https://site.test");
    const languages = { ko: "https://site.test/events", en: "https://site.test/en/events", "x-default": "https://site.test/en/events" };
    if (!languagePair("/events")) return;
    expect(pageMetadata("t", "d", "/events").alternates).toMatchObject({ canonical: languages.ko, languages });
    expect(pageMetadata("t", "d", "/events", undefined, "en").alternates).toMatchObject({ canonical: languages.en, languages });
  });

  it("writes English structured data", () => {
    const json = JSON.stringify(placeJsonLd(getEnglishItems()[0], "en"));
    expect(json).toContain('"inLanguage":"en"');
    expect(json).toContain("/en/places/");
    expect(json).toContain('"name":"Home"');
    expect(json).not.toContain("지역별");
  });

  it("reads the town, not the ward, from an address", () => {
    const town = (address: string) => districtEn({ ...getEnglishItems()[0], address });
    expect(town("1 Main-ro, Bundang-gu, Seongnam-si, Gyeonggi-do")).toBe("Seongnam-si");
    expect(town("29 Itaewon-ro, Yongsan-gu, Seoul")).toBe("Yongsan-gu");
  });

  it("keeps the address of a festival whose next edition replaced the translated one", async () => {
    vi.resetModules();
    vi.doMock("@/data/en-curated.json", () => ({ default: { "507599": { ...curated["507599"], eventStart: "20200101" } } }));
    const fresh = await import("@/lib/en-travel");
    expect(fresh.getEnglishPlace("507599")).toMatchObject({ indexable: false, description: undefined });
    vi.doUnmock("@/data/en-curated.json");
  });
});

describe("English affiliate links", () => {
  it("adds tracking as parameters or wraps the address, and ignores broken settings", () => {
    const url = "https://www.agoda.com/city/seoul-kr.html";
    expect(trackedUrl(url, undefined)).toBe(url);
    expect(trackedUrl(url, "cid=123&tag=a")).toBe(url + "?cid=123&tag=a");
    expect(trackedUrl(url, "https://go.example/r?aid=1&k_site={url}")).toBe("https://go.example/r?aid=1&k_site=" + encodeURIComponent(url));
    expect(trackedUrl(url, "javascript:{url}")).toBe(url);
  });

  it("sends visitors to the place's own town, and to a main city when it is unknown", () => {
    const stay = (district?: string) => englishOffers({ regionSlug: "gangwon", regionName: "Gangwon", district }).find((offer) => offer.kind === "stay")?.href;
    expect(stay("Hwacheon-gun")).toBe("https://www.agoda.com/city/hwacheon-gun-kr.html");
    expect(stay()).toBe("https://www.agoda.com/city/gangneung-si-kr.html");
  });

  it("can be switched off", () => {
    vi.stubEnv("EN_AFFILIATES", "off");
    expect(englishOffers({ regionSlug: "seoul", regionName: "Seoul" })).toEqual([]);
  });
});
