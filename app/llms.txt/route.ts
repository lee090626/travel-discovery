import { SITE_NAME, getSiteOrigin, latestUpdate, themeSearchLabel } from "@/lib/seo";
import { getCollections } from "@/lib/collections";
import { regionSummary, regionThemeSummary } from "@/lib/summary";
import { eventPeriod, getAllTravelItems, getAvailableRegions, getListedEventMonths, getRegionItems, getListedThemeGroups, groupEventsByDate, monthLabel } from "@/lib/travel";

export const dynamic = "force-static";

// llms.txt: 생성형 AI가 사이트 구조와 주요 페이지를 파악하도록 돕는 요약 문서.
export async function GET() {
  const origin = getSiteOrigin() || "";
  const [regions, items, collections] = await Promise.all([getAvailableRegions(), getAllTravelItems(), getCollections()]);
  const link = (name: string, path: string, note: string) => "- [" + name + "](" + origin + path + "): " + note;
  const regionLines = (await Promise.all(regions.map(async (region) => {
    const regionItems = await getRegionItems(region.slug);
    const groups = getListedThemeGroups(regionItems);
    return [
      link(region.name + " 여행지", "/regions/" + region.slug, regionSummary(region.name, groups.map((group) => ({ name: group.theme.name, count: group.items.length })), regionItems)),
      ...groups.map(({ theme, items: themeItems }) => "  " + link(region.name + " " + themeSearchLabel(theme.slug), "/regions/" + region.slug + "/" + theme.slug, regionThemeSummary(region.name, themeSearchLabel(theme.slug), themeItems))),
    ];
  }))).flat();
  const themeLines = getListedThemeGroups(items)
    .map(({ theme, items: themeItems }) => link("전국 " + themeSearchLabel(theme.slug), "/themes/" + theme.slug, theme.description + " (" + themeItems.length + "곳)"));
  const { saturday, sunday, weekend } = groupEventsByDate(items);
  const day = (key: string) => key.slice(0, 4) + "." + key.slice(4, 6) + "." + key.slice(6, 8);
  const updated = latestUpdate(items);

  const body = [
    "# " + SITE_NAME,
    "",
    "> 한국관광공사 TourAPI에 등록된 국내 관광지·문화시설·음식점·여행 코스·행사 정보를 지역과 테마별로 정리한 여행 탐색 사이트입니다. 각 장소 페이지에 주소, 문의처, 행사 기간, 가까운 장소, 정보 수정일과 출처를 함께 제공합니다.",
    "",
    "- 데이터 출처: 한국관광공사 TourAPI (공공누리 이용조건 표시)",
    "- 장소와 행사 수: " + items.length + "곳",
    ...(updated ? ["- 가장 최근 정보 수정일: " + new Date(updated.getTime() + 9 * 3600000).toISOString().slice(0, 10)] : []),
    "- 장소 상세 URL 형식: " + origin + "/places/{id}",
    "- 전체 목록: " + origin + "/sitemap.xml",
    "- English edition: " + origin + "/en",
    "- 최근 바뀐 정보: " + origin + "/rss.xml",
    "- 운영 시간과 일정은 바뀔 수 있으니 방문 전 공식 안내를 확인해야 합니다.",
    "",
    "## 축제와 행사",
    link("이번 주말 축제·행사", "/events", day(saturday) + "–" + day(sunday) + ", " + weekend.length + "개"),
    ...getListedEventMonths(items).map(({ month, items: monthItems }) => link(monthLabel(month) + " 축제·행사", "/events/" + month, monthItems.length + "개")),
    "",
    "### 이번 주말에 열리는 행사",
    ...weekend.map((item) => link(item.title, "/places/" + item.id, item.regionName + ", " + eventPeriod(item))),
    "",
    "## 지역",
    ...regionLines,
    "",
    "## 테마",
    ...themeLines,
    "",
    "## 여행지 모음",
    ...collections.map(({ collection, items: collectionItems }) => link(collection.title, "/collections/" + collection.slug, collection.summary + " (" + collectionItems.length + "곳)")),
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
