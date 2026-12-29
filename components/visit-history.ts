import { load, save } from "@/components/persist";
import { koreaDateKey } from "@/lib/format";

export { koreaDateKey };

// 이 기기에서 열어 본 장소 기록. 서버로 보내지 않으며, 상세 페이지에 이미 보이는 공개 정보만 남긴다.
/** eventEnd: 행사 종료일(YYYYMMDD). 끝난 행사는 보여 주지 않는다. */
export type Visit = { id: string; title: string; regionSlug: string; regionName: string; themeName?: string; imageUrl?: string; period?: string; eventEnd?: string; at: number };

const KEY = "visits";
export const VISIT_LIMIT = 24;
// 공용 기기에서 오래전 다른 사람의 기록이 남아 보이지 않도록 30일이 지난 기록은 버린다.
export const VISIT_TTL_MS = 30 * 86400000;
// 한두 번 본 것으로 취향이라 말하지 않도록, 지역 바로가기는 이만큼 봤을 때만 보여 준다.
export const MIN_REGION_VISITS = 3;

// 저장소 값은 사용자나 같은 출처의 다른 스크립트가 바꿀 수 있으니 믿지 않는다.
// 주소에 들어가는 id·지역은 영숫자와 -만, 이미지는 한국관광공사 서버만 받아 임의 호스트로 요청이 나가지 않게 한다.
const REQUIRED = { id: /^[A-Za-z0-9-]+$/, title: /^/, regionSlug: /^[A-Za-z0-9-]*$/, regionName: /^/ };
const OPTIONAL = { themeName: /^/, period: /^/, eventEnd: /^/, imageUrl: /^https?:\/\/tong\.visitkorea\.or\.kr\// };

function isVisit(value: unknown): value is Visit {
  const visit = Object(value) as Record<string, unknown>;
  const matches = (key: string, pattern: RegExp) => typeof visit[key] === "string" && pattern.test(visit[key]);
  return typeof visit.at === "number" && Object.entries(REQUIRED).every(([key, pattern]) => matches(key, pattern))
    && Object.entries(OPTIONAL).every(([key, pattern]) => visit[key] === undefined || matches(key, pattern));
}

/** 최신순 목록. 같은 장소는 맨 앞으로 옮기고, 오래된 기록부터 잘라 낸다. */
export const withVisit = (list: Visit[], visit: Visit) => [visit, ...list.filter((entry) => entry.id !== visit.id)].slice(0, VISIT_LIMIT);

/** 기기 시계를 앞당겨 남긴 미래 기록은 만료되지 않으므로 함께 버린다. */
export function liveVisits(list: unknown, now = Date.now()) {
  const today = koreaDateKey(now);
  return (Array.isArray(list) ? list : []).filter(isVisit).filter(({ at, eventEnd }) => at <= now + 60000 && now - at <= VISIT_TTL_MS && (!eventEnd || eventEnd >= today));
}

/** 가장 많이 본 지역. 동률이면 더 최근에 본 지역이 앞선다. */
export function topRegion(list: Visit[]) {
  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const { regionSlug: slug, regionName: name } of list) if (slug) counts.set(slug, { name, ...counts.get(slug), slug, count: (counts.get(slug)?.count ?? 0) + 1 });
  const [best] = [...counts.values()].sort((a, b) => b.count - a.count);
  return best?.count >= MIN_REGION_VISITS ? best : undefined;
}

const store = (list: Visit[]) => save(KEY, list.length ? list : undefined);

/** 읽을 때 만료·손상된 기록을 저장소에서도 지운다. 화면에서만 숨기면 30일이 지나도 기기에 남기 때문이다. */
export function loadVisits(now = Date.now()) {
  const stored = load<unknown>(KEY);
  const live = liveVisits(stored, now);
  if (stored !== undefined && live.length !== (stored as Visit[] | null)?.length) store(live);
  return live;
}

export const recordVisit = (visit: Omit<Visit, "at">, now = Date.now()) => store(withVisit(loadVisits(now), { ...visit, at: now }));
export const clearVisits = () => store([]);

/** 지운 직후 되돌리기. 지운 뒤 다른 탭에서 새로 본 곳은 앞에 두고, 저장할 때와 같은 검사를 다시 거친다. */
export function restoreVisits(list: Visit[], now = Date.now()) {
  const current = loadVisits(now);
  const merged = [...current, ...liveVisits(list, now).filter(({ id }) => !current.some((entry) => entry.id === id))].slice(0, VISIT_LIMIT);
  store(merged);
  return merged;
}
