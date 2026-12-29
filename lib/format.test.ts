import { describe, expect, it } from "vitest";
import { directions } from "@/lib/format";

const place = { title: "카페, 바다/숲", contentTypeId: "12", address: "부산 중구", location: { lat: 35.1, lng: 129.03 } };

describe("directions", () => {
  it("opens Kakao Map with the destination filled in and keeps commas out of the name", () => {
    const { label, href } = directions(place, "ko");
    expect(label).toBe("길찾기");
    expect(decodeURIComponent(href)).toBe("https://map.kakao.com/link/to/카페  바다 숲,35.1,129.03");
    expect(directions({ ...place, contentTypeId: "25" }, "ko").label).toBe("출발점 길찾기");
  });
  it("searches by address when there are no coordinates", () => {
    expect(decodeURIComponent(directions({ ...place, location: undefined }, "ko").href)).toBe("https://map.kakao.com/link/search/부산 중구");
  });
  it("uses Google Maps in English", () => {
    expect(new URL(directions(place, "en").href).searchParams.get("destination")).toBe("35.1,129.03");
  });
});
