import { describe, expect, it } from "vitest";
import { clip, placeDescription, placeJsonLd, placeTitle } from "@/lib/seo";
import { eventsSummary, regionSummary } from "@/lib/summary";
import { cityName, getNearbyItems, type TravelItem } from "@/lib/travel";

const place = (id: string, extra: Partial<TravelItem> = {}): TravelItem => ({
  id, title: id, regionSlug: "jeju", regionName: "제주특별자치도", themeSlug: "nature", contentTypeId: "12",
  address: "제주특별자치도 제주시 애월읍 1", description: "소개", sourceName: "test", sourceUrl: "https://example.com", ...extra,
});
const entityOf = (item: TravelItem) => (placeJsonLd(item)["@graph"] as Record<string, unknown>[])[1];

describe("place metadata", () => {
  it("puts the short region name and city in the title", () => {
    expect(placeTitle(place("한라산"))).toBe("한라산 - 제주도 제주시 여행 정보");
    expect(cityName(place("a", { address: "세종특별자치시 조치원읍 1" }))).toBeUndefined();
  });

  it("answers when and where before the overview", () => {
    const event = place("축제", { contentTypeId: "15", themeSlug: "events", eventStartDate: "20261201", eventEndDate: "20261203" });
    expect(placeDescription(event)).toBe("2026.12.01 — 2026.12.03 · 제주특별자치도 제주시 애월읍 1. 소개");
  });

  it("clips at a word boundary", () => {
    expect(clip("가나다 라마바 사아자", 9)).toBe("가나다 라마바…");
  });
});

describe("placeJsonLd", () => {
  it("keeps address and phone off types that do not have them", () => {
    const event = entityOf(place("e", { contentTypeId: "15", eventStartDate: "20261201", eventEndDate: "20261203", telephone: "02-1" }));
    expect(event).toMatchObject({ "@type": "Event", startDate: "2026-12-01", location: { "@type": "Place" } });
    expect(event).not.toHaveProperty("telephone");
    expect(entityOf(place("c", { contentTypeId: "25" }))).not.toHaveProperty("address");
    expect(entityOf(place("f", { contentTypeId: "39", telephone: "02-1" }))).toMatchObject({ "@type": "FoodEstablishment", telephone: "02-1" });
  });

  it("omits photos without a confirmed license", () => {
    expect(entityOf(place("p", { imageUrl: "https://example.com/a.jpg" })).image).toBeUndefined();
  });
});

it("lists nearby places by distance and drops far ones", () => {
  const at = (id: string, lat: number) => place(id, { location: { lat, lng: 126.5 } });
  const items = [at("far", 34.5), at("b", 33.45), at("a", 33.41), at("self", 33.4)];
  const nearby = getNearbyItems(items[3], items);
  expect(nearby.map((entry) => entry.item.id)).toEqual(["a", "b"]);
  expect(nearby[0].km).toBeCloseTo(1.11, 1);
});

it("only ranks cities when there is more than one", () => {
  const one = regionSummary("제주특별자치도", [{ name: "음식", count: 1 }], [place("a")]);
  expect(one).not.toContain("순으로");
  expect(eventsSummary("이번 주말", [])).toBe("이번 주말에 열리는 행사가 아직 없어요.");
});
