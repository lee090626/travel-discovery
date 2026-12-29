import snapshot from "@/data/kto-snapshot.json";
import regions from "@/data/regions.json";
import { addDays, formatDate, koreaDateKey, parseDate } from "@/lib/format";

/** city: 영문판 숙소 링크가 쓰는 Agoda 도시. 세종은 도시 페이지가 없어 대전으로 보낸다. */
export type Region = { slug: string; areaCode: string; name: string; shortName: string; en: string; city: string; stayUrl: string; tour: { title: string; url: string }; summary?: string };
export const REGIONS: Region[] = regions;

/** label: 사람들이 실제로 검색하는 짧은 말. 제목과 요약에 쓴다. */
export const THEMES = [
  { slug: "nature", name: "자연과 바다", label: "자연 명소", en: "Nature & Parks", icon: "waves", description: "바다와 호수, 숲처럼 자연 가까이에서 쉬어갈 수 있는 여행지를 모았어요." },
  { slug: "culture", name: "역사와 문화", label: "역사·문화 명소", en: "Culture & History", icon: "landmark", description: "지역의 유산과 생활문화가 담긴 공간을 살펴보고, 주변 장소를 함께 이어 보세요." },
  { slug: "outdoor", name: "야외 활동", label: "야외 활동", en: "Outdoor Activities", icon: "walk", description: "야외에서 몸을 움직이며 즐길 수 있는 관광 정보를 모았어요." },
  { slug: "courses", name: "여행 코스", label: "여행 코스", en: "Itineraries", icon: "route", description: "한국관광공사에 등록된 여행 코스 정보를 확인해 보세요." },
  { slug: "food", name: "음식", label: "음식점", en: "Food", icon: "food", description: "지역에 등록된 음식점 정보를 살펴보고 방문 전 영업 정보를 확인해 보세요." },
  { slug: "events", name: "축제와 행사", label: "축제·행사", en: "Festivals & Events", icon: "calendar", description: "개최 중이거나 앞으로 열릴 예정인 행사 정보를 날짜와 함께 확인해 보세요." },
] as const;
export type Theme = (typeof THEMES)[number];
export type ThemeSlug = Theme["slug"];

export type TravelItem = {
  id: string;
  title: string;
  regionSlug: string;
  regionName: string;
  address?: string;
  /** WGS84 좌표. 한국 범위 밖이거나 없으면 비운다. */
  location?: { lat: number; lng: number };
  /** 법정동 시군구 코드 5자리 */
  sigunguCode?: string;
  description?: string;
  /** 공공누리 이용조건이 확인된 사진만 담는다. */
  imageUrl?: string;
  imageLicense?: "Type1" | "Type3";
  telephone?: string;
  homepageUrl?: string;
  visitInfo?: { label: string; value: string }[];
  themeSlug: ThemeSlug;
  /** 12 관광지, 14 문화시설, 15 행사, 25 여행 코스, 39 음식점 */
  contentTypeId: string;
  eventStartDate?: string;
  eventEndDate?: string;
  sourceName: string;
  sourceUrl: string;
  updatedAt?: string;
};

export type KtoRecord = Record<string, unknown>;

export const plainText = (input: string) => input.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim();

function webUrl(input: string) {
  return URL.canParse(input) && /^https?:/i.test(input) ? new URL(input) : undefined;
}

// API 값으로 찾으므로, "constructor" 같은 값에 걸리지 않게 객체 대신 Map을 쓴다.
const THEME_BY_TYPE = new Map<string, ThemeSlug>([["15", "events"], ["25", "courses"], ["39", "food"], ["14", "culture"]]);
const THEME_BY_CATEGORY = new Map<string, ThemeSlug>([["A01", "nature"], ["A02", "culture"], ["A03", "outdoor"]]);
const themeOf = (contentTypeId: string, category: string) => THEME_BY_TYPE.get(contentTypeId) ?? THEME_BY_CATEGORY.get(category) ?? (contentTypeId === "12" ? "nature" : undefined);

export function mapApiRecord(record: KtoRecord, region: Region): TravelItem | undefined {
  const raw = (key: string) => String(record[key] ?? "").trim();
  const text = (key: string) => plainText(raw(key)) || undefined;
  // 형식이 깨진 날짜는 없는 것으로 본다. 화면과 구조화 데이터가 따로 검사하지 않아도 된다.
  const date = (key: string) => (parseDate(raw(key)) ? raw(key) : "");
  const [id, title, contentTypeId] = [raw("contentid"), text("title"), raw("contenttypeid")];
  const themeSlug = themeOf(contentTypeId, raw("cat1"));
  if (!id || !title || !themeSlug) return undefined;

  const [lat, lng] = [Number(raw("mapy")), Number(raw("mapx"))];
  // 세종은 시도·시군구 두 값 모두 5자리 전체 코드(36110)로 온다.
  const sigungu = raw("lDongSignguCd").length === 5 ? raw("lDongSignguCd") : raw("lDongRegnCd") + raw("lDongSignguCd");
  const image = webUrl(raw("firstimage") || raw("firstimage2"));
  const license = raw("cpyrhtDivCd");
  const licensed = image?.hostname === "tong.visitkorea.or.kr" && (license === "Type1" || license === "Type3");
  return {
    id,
    title,
    regionSlug: region.slug,
    regionName: region.name,
    address: text("addr1"),
    location: lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132 ? { lat, lng } : undefined,
    sigunguCode: /^\d{5}$/.test(sigungu) ? sigungu : undefined,
    description: text("overview"),
    imageUrl: licensed ? image.href.replace(/^http:/, "https:") : undefined,
    imageLicense: licensed ? license : undefined,
    telephone: text("tel"),
    homepageUrl: webUrl(raw("homepage").match(/href=["']([^"']+)["']/i)?.[1] ?? text("homepage") ?? "")?.href,
    themeSlug,
    contentTypeId,
    eventStartDate: date("eventstartdate"),
    eventEndDate: date("eventenddate"),
    sourceName: "한국관광공사 TourAPI",
    sourceUrl: "https://www.data.go.kr/data/15101578/openapi.do",
    updatedAt: date("modifiedtime"),
  };
}

// 정적 사이트라 "오늘"은 빌드일(KST)이고, 매일 재배포로 갱신된다.
const TODAY = koreaDateKey();
export const isEnded = (item: TravelItem) => item.contentTypeId === "15" && (item.eventEndDate || "") < TODAY;

// `npm run data:fetch`가 만든 스냅샷만 읽고 API는 부르지 않는다. 설명이 없는 장소는 얇은 페이지가 되므로 뺀다.
const { regions: lists, details } = snapshot as { regions: Record<string, KtoRecord[]>; details: Record<string, KtoRecord> };
const places = REGIONS.flatMap((region) => (lists[region.areaCode] ?? []).flatMap((record) => mapApiRecord({ ...details[String(record.contentid)], ...record }, region) ?? [])).filter((item) => item.description);
const listed = places.filter((item) => !isEnded(item));
// 끝난 행사는 목록·사이트맵에서 빠지지만, 이미 수집된 URL이 404가 되지 않도록 noindex 페이지로 남긴다.
const ended = places.filter(isEnded);
const pages = new Map([...ended, ...listed].map((item) => [item.id, { item, ended: isEnded(item) }]));

export const getAllTravelItems = () => listed;
export const getEndedEventItems = () => ended;
export const getTravelPage = (id: string) => pages.get(id);
export const getRegion = (slug: string) => REGIONS.find((region) => region.slug === slug) as Region;
export const getTheme = (slug: ThemeSlug) => THEMES.find((theme) => theme.slug === slug) as Theme;
export const inRegion = (items: TravelItem[], slug: string) => items.filter((item) => item.regionSlug === slug);

// 장소가 이 수 이상인 테마와 달만 목록 페이지로 노출한다. 페이지, 내비게이션, 사이트맵, llms.txt가 이 기준을 공유한다.
export const MIN_LISTED = 2;

export const getListedThemes = (items: TravelItem[], min = MIN_LISTED) => THEMES.map((theme) => ({ theme, items: items.filter((item) => item.themeSlug === theme.slug) })).filter((group) => group.items.length >= min);

/** 주소 두 번째 낱말의 시·군·구("서울특별시 종로구 …" → "종로구"). */
export const cityName = (item: TravelItem) => item.address?.split(" ")[1]?.match(/^[가-힣]+[시군구]$/)?.[0];

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** 직선거리 10km 안의 가까운 장소. 여행 코스는 좌표가 출발점 하나뿐이라 뺀다. */
export function getNearbyItems({ id, location, contentTypeId }: TravelItem, items: TravelItem[], limit = 4) {
  if (!location || contentTypeId === "25") return [];
  return items
    .flatMap((item) => (item.location && item.id !== id && item.contentTypeId !== "25" ? { item, km: distanceKm(location, item.location) } : []))
    .filter(({ km }) => km <= 10)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

/** 기간이 [from, to]와 하루라도 겹치고 아직 끝나지 않은 행사를 시작일 순으로. */
function eventsBetween(items: TravelItem[], from: string, to: string, today: string) {
  const dates = (item: TravelItem) => [item.eventStartDate || "", item.eventEndDate || ""];
  return items
    .filter((item) => {
      const [start, end] = dates(item);
      return item.themeSlug === "events" && start && end >= today && end >= from && start <= to;
    })
    .sort((a, b) => dates(a).join().localeCompare(dates(b).join()));
}

/** 이번 주말은 다가오는 토·일이고, 오늘이 일요일이면 어제부터다. nextMonth는 주말 행사를 뺀 30일 안에 시작하는 행사. */
export function groupEventsByDate(items: TravelItem[], today = TODAY) {
  const day = new Date(formatDate(today, "-")).getUTCDay();
  const saturday = addDays(today, day === 0 ? -1 : 6 - day);
  const sunday = addDays(saturday, 1);
  const weekend = eventsBetween(items, saturday, sunday, today);
  return { saturday, sunday, weekend, nextMonth: eventsBetween(items, today, addDays(today, 30), today).filter((item) => !weekend.includes(item)) };
}

/** 월별 행사 페이지: 빌드일이 속한 달부터 세 달. */
export const getEventMonths = (today = TODAY) => [0, 1, 2].map((offset) => new Date(Date.UTC(+today.slice(0, 4), +today.slice(4, 6) - 1 + offset)).toISOString().slice(0, 7));

export function getMonthEvents(items: TravelItem[], month: string, today = TODAY) {
  const key = month.replace("-", "");
  return eventsBetween(items, key + "01", key + "31", today);
}

export const getListedEventMonths = (items: TravelItem[]) => getEventMonths()
  .map((month) => ({ month, label: Number(month.slice(0, 4)) + "년 " + Number(month.slice(5)) + "월", items: getMonthEvents(items, month) }))
  .filter((group) => group.items.length >= MIN_LISTED);
