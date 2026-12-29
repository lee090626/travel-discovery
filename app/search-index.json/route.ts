import type { SearchIndex } from "@/components/search";
import { eventPeriod } from "@/lib/format";
import { getAllTravelItems, THEMES } from "@/lib/travel";

export const dynamic = "force-static";

/** 검색 화면이 브라우저에서 읽는 색인. 검색 페이지 HTML에 전체 장소를 넣지 않도록 따로 내보낸다. */
export function GET() {
  const index: SearchIndex = {
    themes: Object.fromEntries(THEMES.map(({ slug, name, icon }) => [slug, { name, icon }])),
    places: getAllTravelItems().map((item) => ({
      id: item.id, title: item.title, theme: item.themeSlug, region: item.regionName, period: eventPeriod(item) || undefined, photo: item.imageUrl,
      text: [item.address, item.description].filter(Boolean).join(" "),
    })),
  };
  return Response.json(index);
}
