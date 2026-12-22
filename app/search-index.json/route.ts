import type { SearchIndex } from "@/components/search-index";
import { eventPeriod, getAllTravelItems, THEMES } from "@/lib/travel";

export const dynamic = "force-static";

// 검색 화면이 브라우저에서 읽는 색인. 검색 페이지 HTML에 전체 장소를 넣지 않도록 따로 내보낸다.
export async function GET() {
  const index: SearchIndex = {
    themes: Object.fromEntries(THEMES.map((theme) => [theme.slug, { name: theme.name, icon: theme.icon }])),
    places: (await getAllTravelItems()).map((item) => ({
      id: item.id,
      title: item.title,
      theme: item.themeSlug,
      region: item.regionName || undefined,
      period: eventPeriod(item) || undefined,
      photo: item.imageLicense ? item.imageUrl : undefined,
      text: [item.address, item.description].filter(Boolean).join(" ") || undefined,
    })),
  };
  return Response.json(index);
}
