import { describe, expect, it } from "vitest";
import { type Suggestion, suggest } from "@/components/suggest";

const LIST: Suggestion[] = [
  ["부산 가볼만한 곳", "154곳", "/regions/busan"],
  ["부산 음식점", "93곳", "/regions/busan/food"],
  ["전국 음식점", "900곳", "/themes/food"],
  ["북촌한옥마을 감고당길", "서울 종로구", "/places/1"],
  ["감고당길", "서울", "/places/2"],
  ["밀면집", "부산 중구", "/places/3"],
];
const hrefs = (input: string, limit?: number) => suggest(LIST, input, limit).map(([, , href]) => href);

describe("suggest", () => {
  it("puts the exact name first, then names that contain the words", () => {
    expect(hrefs("감고당길")).toEqual(["/places/2", "/places/1"]);
    expect(hrefs("한옥 감고당")).toEqual(["/places/1"]);
  });
  it("ignores spaces and finds places by region", () => {
    expect(hrefs("부산음식점")).toEqual(["/regions/busan/food"]);
    expect(hrefs("부산")).toEqual(["/regions/busan", "/regions/busan/food", "/places/3"]);
    expect(hrefs("중구 밀면")).toEqual(["/places/3"]);
  });
  it("returns nothing for blank or unknown input and respects the limit", () => {
    expect(hrefs("  ")).toEqual([]);
    expect(hrefs("없는곳")).toEqual([]);
    expect(hrefs("부산", 1)).toHaveLength(1);
  });
});
