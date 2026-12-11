// 이 기기에서 열어 본 장소 기록. 홈에서 "최근 본 여행지"와 자주 본 지역 바로가기를 보여 주는 데만 쓴다.
// 계정이 없는 정적 사이트라 서버로 보내지 않고, 다른 기기로 이어지지도 않는다.
// 검색어는 담지 않고, 상세 페이지에 이미 보이는 공개 정보(이름, 지역, 테마, 기간)만 남긴다.

import { load, save } from "@/components/persist";

export type Visit = {
  id: string;
  title: string;
  regionSlug: string;
  regionName: string;
  themeName?: string;
  imageUrl?: string;
  period?: string;
  // 행사 종료일(YYYYMMDD). 끝난 행사는 빌드에서 빠져 404가 되므로 보여 주지 않는다.
  eventEnd?: string;
  at: number;
};

const KEY = "visits";
export const VISIT_LIMIT = 24;
// 공용 기기에서 오래전 다른 사람의 기록이 남아 보이지 않도록 30일이 지난 기록은 버린다.
export const VISIT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
// 지역 바로가기는 같은 지역 장소를 이만큼 이상 봤을 때만 보여 준다. 한두 번 본 것으로 취향이라 말하지 않는다.
export const MIN_REGION_VISITS = 3;

const optionalString = (value: unknown) => value === undefined || typeof value === "string";
// 저장소 값은 사용자나 같은 출처의 다른 스크립트가 바꿀 수 있으니 믿지 않는다.
// 주소에 들어가는 id·지역은 영숫자와 -만, 이미지는 한국관광공사 이미지 서버만 받아 임의 호스트로 요청이 나가지 않게 한다.
const SAFE_SEGMENT = /^[A-Za-z0-9-]*$/;
const IMAGE_ORIGIN = /^https?:\/\/tong\.visitkorea\.or\.kr\//;

function isVisit(value: unknown): value is Visit {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "string" && v.id !== "" && SAFE_SEGMENT.test(v.id)
    && typeof v.title === "string" && typeof v.regionSlug === "string" && SAFE_SEGMENT.test(v.regionSlug)
    && typeof v.regionName === "string" && typeof v.at === "number"
    && optionalString(v.themeName) && optionalString(v.period) && optionalString(v.eventEnd)
    && (v.imageUrl === undefined || (typeof v.imageUrl === "string" && IMAGE_ORIGIN.test(v.imageUrl)));
}

// 같은 장소는 맨 앞으로 옮기고, 오래된 기록부터 잘라 낸다(최신순).
export function withVisit(list: Visit[], visit: Visit, limit = VISIT_LIMIT) {
  return [visit, ...list.filter((entry) => entry.id !== visit.id)].slice(0, limit);
}

export function koreaDateKey(now: number) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10).replace(/-/g, "");
}

// 기기 시계를 앞당겨 남긴 미래 기록은 만료되지 않으므로 버린다.
export function liveVisits(list: unknown, now = Date.now()): Visit[] {
  if (!Array.isArray(list)) return [];
  const today = koreaDateKey(now);
  return list.filter(isVisit).filter((visit) => visit.at <= now + 60000 && now - visit.at <= VISIT_TTL_MS && (!visit.eventEnd || visit.eventEnd >= today));
}

// 가장 많이 본 지역. 동률이면 더 최근에 본 지역이 앞선다(list는 최신순).
export function topRegion(list: Visit[], min = MIN_REGION_VISITS) {
  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const visit of list) {
    if (!visit.regionSlug) continue;
    const entry = counts.get(visit.regionSlug) ?? { slug: visit.regionSlug, name: visit.regionName, count: 0 };
    entry.count += 1;
    counts.set(visit.regionSlug, entry);
  }
  let best: { slug: string; name: string; count: number } | undefined;
  for (const entry of counts.values()) if (!best || entry.count > best.count) best = entry;
  return best && best.count >= min ? best : undefined;
}

// 읽을 때 만료·손상된 기록을 저장소에서도 지운다. 화면에서만 숨기면 30일이 지나도 기기에 남기 때문이다.
export function loadVisits(now = Date.now()) {
  const stored = load<unknown>(KEY);
  const live = liveVisits(stored, now);
  if (stored !== undefined && (!Array.isArray(stored) || live.length !== stored.length)) save(KEY, live.length ? live : undefined);
  return live;
}

export function recordVisit(visit: Omit<Visit, "at">, now = Date.now()) {
  save(KEY, withVisit(loadVisits(now), { ...visit, at: now }));
}

export function clearVisits() {
  save(KEY, undefined);
}

// 지운 직후 "되돌리기"로 방금 지운 목록을 다시 남긴다.
// 지운 뒤 다른 탭에서 새로 본 곳은 앞에 두고, 저장할 때와 같은 검사(만료·형식)를 다시 거친다.
export function restoreVisits(list: Visit[], now = Date.now()) {
  const current = loadVisits(now);
  const merged = liveVisits([...current, ...list.filter((visit) => !current.some((entry) => entry.id === visit.id))], now).slice(0, VISIT_LIMIT);
  save(KEY, merged.length ? merged : undefined);
  return merged;
}
