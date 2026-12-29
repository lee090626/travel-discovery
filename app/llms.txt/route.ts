import { collections, months, regions, themes } from "@/components/pages-ko";
import { eventPeriod, formatDate, koreaDateKey } from "@/lib/format";
import { latestUpdate, SITE } from "@/lib/seo";
import { getSiteOrigin } from "@/lib/site-origin";
import { regionThemeSummary } from "@/lib/summary";
import { getAllTravelItems, groupEventsByDate } from "@/lib/travel";

export const dynamic = "force-static";

/** llms.txt: 생성형 AI가 사이트 구조와 주요 페이지를 파악하도록 돕는 요약 문서. */
export function GET() {
  const origin = getSiteOrigin() || "";
  const items = getAllTravelItems();
  const { saturday, sunday, weekend } = groupEventsByDate(items);
  const updated = latestUpdate(items);
  const link = (name: string, path: string, note: string) => "- [" + name + "](" + origin + path + "): " + note;

  const body = `# ${SITE.ko.name}

> 한국관광공사 TourAPI에 등록된 국내 관광지·문화시설·음식점·여행 코스·행사 정보를 지역과 테마별로 정리한 여행 탐색 사이트입니다. 각 장소 페이지에 주소, 문의처, 행사 기간, 가까운 장소, 정보 수정일과 출처를 함께 제공합니다.

- 데이터 출처: 한국관광공사 TourAPI (공공누리 이용조건 표시)
- 장소와 행사 수: ${items.length}곳
- 가장 최근 정보 수정일: ${updated && formatDate(koreaDateKey(updated.getTime()), "-")}
- 장소 상세 URL 형식: ${origin}/places/{id}
- 전체 목록: ${origin}/sitemap.xml
- English edition: ${origin}/en
- 최근 바뀐 정보: ${origin}/rss.xml
- 운영 시간과 일정은 바뀔 수 있으니 방문 전 공식 안내를 확인해야 합니다.

## 축제와 행사
${[
  link("이번 주말 축제·행사", "/events", formatDate(saturday) + "–" + formatDate(sunday) + ", " + weekend.length + "개"),
  ...months.map(({ month, label, items: events }) => link(label + " 축제·행사", "/events/" + month, events.length + "개")),
].join("\n")}

### 이번 주말에 열리는 행사
${weekend.map((item) => link(item.title, "/places/" + item.id, item.regionName + ", " + eventPeriod(item))).join("\n")}

## 지역
${regions.flatMap(({ region: { name, slug }, groups, summary }) => [
  link(name + " 여행지", "/regions/" + slug, summary),
  ...groups.map(({ theme, items: places }) => "  " + link(name + " " + theme.label, "/regions/" + slug + "/" + theme.slug, regionThemeSummary(name, theme.label, places))),
]).join("\n")}

## 테마
${themes.map(({ theme, items: places }) => link("전국 " + theme.label, "/themes/" + theme.slug, theme.description + " (" + places.length + "곳)")).join("\n")}

## 여행지 모음
${collections.map(({ title, slug, summary, items: places }) => link(title, "/collections/" + slug, summary + " (" + places.length + "곳)")).join("\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
