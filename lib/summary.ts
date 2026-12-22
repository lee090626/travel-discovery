import { parseUpdatedAt } from "@/lib/seo";
import { cityName, eventPeriod, type TravelItem } from "@/lib/travel";

// 검색 결과와 AI 답변에 그대로 인용될 수 있는 한두 문장 요약. 스냅샷에서 센 사실만 쓰고, 평가나 추측은 넣지 않는다.

function topCounts(names: (string | undefined)[], limit = 3) {
  const counts = new Map<string, number>();
  for (const name of names) if (name) counts.set(name, (counts.get(name) || 0) + 1);
  // 한 곳뿐인 이름은 "많다"고 하지 않고, 남는 이름이 하나면 "순으로"가 성립하지 않아 비운다.
  const top = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).slice(0, limit);
  return top.length > 1 ? top.map(([name, count]) => name + " " + count + "곳").join(", ") : "";
}

function examples(items: TravelItem[]) {
  return items.slice(0, 3).map((item) => item.title).join(", ");
}

export function regionSummary(regionName: string, themes: { name: string; count: number }[], items: TravelItem[]) {
  const byTheme = [...themes].sort((a, b) => b.count - a.count).map((theme) => theme.name + " " + theme.count + "곳").join(", ");
  const cities = topCounts(items.map(cityName));
  return regionName + " 여행지와 행사 " + items.length + "곳을 모았어요."
    + (byTheme ? " 테마별로는 " + byTheme + "이에요." : "")
    + (cities ? " " + cities + " 순으로 많아요." : "");
}

export function countLabel(items: TravelItem[]) {
  return items.length + (items.every((item) => item.themeSlug === "events") ? "개" : "곳");
}

export function regionThemeSummary(regionName: string, label: string, items: TravelItem[]) {
  const cities = topCounts(items.map(cityName));
  return regionName + " " + label + " " + countLabel(items) + (countLabel(items).endsWith("곳") ? "을" : "를") + " 모았어요."
    + (cities ? " " + cities + " 순으로 많아요." : "")
    + " " + examples(items) + " 등이 있어요.";
}

export function themeSummary(items: TravelItem[]) {
  const regions = topCounts(items.map((item) => item.regionName));
  return new Set(items.map((item) => item.regionSlug)).size + "개 지역, " + items.length + "곳이에요."
    + (regions ? " " + regions + " 순으로 많아요." : "");
}

export function eventsSummary(when: string, items: TravelItem[]) {
  if (!items.length) return when + "에 열리는 행사가 아직 없어요.";
  // 일 년 내내 이어지는 상설 공연보다 기간이 짧은 축제를 먼저 예로 든다.
  const length = (item: TravelItem) => (parseUpdatedAt(item.eventEndDate)?.getTime() || 0) - (parseUpdatedAt(item.eventStartDate)?.getTime() || 0);
  const named = items.toSorted((a, b) => length(a) - length(b)).slice(0, 3).map((item) => item.title + "(" + item.regionName + ", " + eventPeriod(item) + ")").join(", ");
  return when + "에는 전국 " + new Set(items.map((item) => item.regionSlug)).size + "개 지역에서 축제·행사 " + items.length + "개가 열려요. " + named + " 등이 있어요.";
}
