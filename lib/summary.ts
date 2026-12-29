import { eventPeriod, parseDate } from "@/lib/format";
import { cityName, getTheme, type TravelItem } from "@/lib/travel";

// 검색 결과와 AI 답변에 그대로 인용될 수 있는 한두 문장 요약. 스냅샷에서 센 사실만 쓰고, 평가나 추측은 넣지 않는다.

/** 많은 순서대로 [이름, 개수]. */
function tally(names: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const name of names) if (name) counts.set(name, (counts.get(name) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function ranking(names: (string | undefined)[]) {
  // 한 곳뿐인 이름은 "많다"고 하지 않고, 남는 이름이 하나면 "순으로"가 성립하지 않아 비운다.
  const top = tally(names).filter(([, count]) => count > 1).slice(0, 3);
  return top.length > 1 ? " " + top.map(([name, count]) => name + " " + count + "곳").join(", ") + " 순으로 많아요." : "";
}

const regionCount = (items: TravelItem[]) => new Set(items.map((item) => item.regionSlug)).size;
const examples = (items: TravelItem[], describe = (item: TravelItem) => item.title) => items.slice(0, 3).map(describe).join(", ");

export const countLabel = (items: TravelItem[]) => items.length + (items.every((item) => item.themeSlug === "events") ? "개" : "곳");

export function regionSummary(regionName: string, themes: { name: string; count: number }[], items: TravelItem[]) {
  const byTheme = themes.toSorted((a, b) => b.count - a.count).map((theme) => theme.name + " " + theme.count + "곳").join(", ");
  return regionName + " 여행지와 행사 " + items.length + "곳을 모았어요." + (byTheme && " 테마별로는 " + byTheme + "이에요.") + ranking(items.map(cityName));
}

export function regionThemeSummary(regionName: string, label: string, items: TravelItem[]) {
  const count = countLabel(items);
  return regionName + " " + label + " " + count + (count.endsWith("곳") ? "을" : "를") + " 모았어요." + ranking(items.map(cityName)) + " " + examples(items) + " 등이 있어요.";
}

export const themeSummary = (items: TravelItem[]) => regionCount(items) + "개 지역, " + items.length + "곳이에요." + ranking(items.map((item) => item.regionName));

export function eventsSummary(when: string, items: TravelItem[]) {
  if (!items.length) return when + "에 열리는 행사가 아직 없어요.";
  // 일 년 내내 이어지는 상설 공연보다 기간이 짧은 축제를 먼저 예로 든다.
  const length = (item: TravelItem) => Number(parseDate(item.eventEndDate)) - Number(parseDate(item.eventStartDate));
  const named = examples(items.toSorted((a, b) => length(a) - length(b)), (item) => item.title + "(" + item.regionName + ", " + eventPeriod(item) + ")");
  return when + "에는 전국 " + regionCount(items) + "개 지역에서 축제·행사 " + items.length + "개가 열려요. " + named + " 등이 있어요.";
}

export function listSummaryEn(where: string, items: TravelItem[]) {
  const types = tally(items.map((item) => getTheme(item.themeSlug).en));
  return items.length + " places and events " + where + ", including " + examples(items) + "."
    + (types.length > 1 ? " By type: " + types.map(([name, count]) => name + " (" + count + ")").join(", ") + "." : "");
}
