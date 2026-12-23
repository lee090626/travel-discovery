import { THEME_NAMES_EN } from "@/lib/en-labels";
import type { TravelItem } from "@/lib/travel";

// lib/summary.ts처럼 스냅샷에서 센 사실만 쓴다.
export function listSummaryEn(where: string, items: TravelItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(THEME_NAMES_EN[item.themeSlug], (counts.get(THEME_NAMES_EN[item.themeSlug]) || 0) + 1);
  const themes = [...counts].sort((a, b) => b[1] - a[1]).map(([name, count]) => name + " (" + count + ")").join(", ");
  return items.length + " places and events " + where + ", including " + items.slice(0, 3).map((item) => item.title).join(", ") + "."
    + (counts.size > 1 ? " By type: " + themes + "." : "");
}
