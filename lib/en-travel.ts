import curatedData from "@/data/en-curated.json";
import snapshotData from "@/data/kto-snapshot-en.json";
import { localPath, REGION_NAMES_EN } from "@/lib/en-labels";
import { getKtoRegionItems, type KtoRecord, koreaDateKey, mapApiRecord, plainText, REGIONS, THEMES, type TravelItem } from "@/lib/travel";

// 영문 장소는 두 곳에서 온다.
// 1. data/kto-snapshot-en.json: TourAPI 영문 서비스 수집본(scripts/fetch-english-data.mjs). 우선한다.
// 2. data/en-curated.json: 한국어 스냅샷의 사실만 직접 옮긴 소수. 수집본이 비어 있어도 영문판이 서게 한다.
// 영문 제목과 설명이 둘 다 있는 장소만 페이지가 된다.
export type EnglishItem = TravelItem & {
  ended: boolean;
  indexable: boolean;
  /** 짝이 되는 한국어 장소. 표지판이나 택시에서 보여 줄 한국어 이름과 주소로도 쓴다. */
  korean?: { id: string; title: string; address?: string };
};

type CuratedPlace = { title: string; address: string; description: string; hours?: string; closed?: string; eventStart?: string };
type EnglishRecord = KtoRecord & { pageId: string; koId?: string; areacode?: string; title: string; overview?: string; hours?: string; closed?: string; fee?: string };

const CURATED = curatedData as Record<string, CuratedPlace>;
const SNAPSHOT = (snapshotData as { places: Record<string, EnglishRecord> }).places;

// 이보다 짧은 설명은 검색 결과에 올릴 만큼 내용이 없다고 보고 noindex로 둔다.
export const MIN_INDEXED_DESCRIPTION = 120;
// 색인 가능한 장소가 이보다 적은 지역·테마는 영문 목록 페이지를 만들지 않는다.
export const MIN_ENGLISH_LIST = 3;
const CURATED_SOURCE = "Korea Tourism Organization (translated from Korean)";
const API_SOURCE = { sourceName: "Korea Tourism Organization TourAPI", sourceUrl: "https://www.data.go.kr/data/15101753/openapi.do" };

const ENTITIES: Record<string, string> = { quot: '"', "#39": "'", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…", middot: "·" };

// 영문 API 글에는 HTML 문자 참조가 섞여 온다. 태그는 plainText가 지운다.
function decode(text = "") {
  return text.replace(/&(#39|[a-z]+);/g, (whole, name) => ENTITIES[name] ?? whole);
}

function visitInfo(record: { hours?: string; closed?: string; fee?: string }) {
  const facts = [["Hours", record.hours], ["Closed", record.closed], ["Admission", record.fee]] as const;
  return facts.flatMap(([label, text]) => (text ? [{ label, value: plainText(decode(text)) }] : []));
}

// "Gyeongbokgung Palace (경복궁)"에서 한국어 이름은 따로 보여 주므로 제목에서 뺀다.
function englishTitle(title: string) {
  return title.replace(/\s*\([^()]*[가-힣][^()]*\)/g, "").trim();
}

function finish(item: TravelItem, korean: TravelItem | undefined, today: string): EnglishItem {
  const ended = item.contentTypeId === "15" && !(item.eventEndDate && item.eventEndDate >= today);
  return {
    ...item,
    regionName: REGION_NAMES_EN[item.regionSlug],
    ended,
    indexable: !ended && Boolean(item.address) && (item.description?.length || 0) >= MIN_INDEXED_DESCRIPTION,
    korean: korean && { id: korean.id, title: korean.title, address: korean.address },
  };
}

function buildItems(today: string): EnglishItem[] {
  const korean = new Map(REGIONS.flatMap((region) => [...getKtoRegionItems(region), ...getKtoRegionItems(region, true)]).map((item) => [item.id, item]));
  const items = new Map<string, EnglishItem>();

  for (const record of Object.values(SNAPSHOT)) {
    const pair = record.koId ? korean.get(record.koId) : undefined;
    const region = REGIONS.find((entry) => (pair ? entry.slug === pair.regionSlug : entry.areaCode === record.areacode));
    const mapped = region && mapApiRecord({ ...record, title: decode(record.title), overview: decode(record.overview), contentid: record.pageId }, region);
    const title = englishTitle(mapped?.title || "");
    if (!mapped?.description || !title || /[가-힣]/.test(title)) continue;
    // 수집본이 색인하기에 부족하면 직접 옮긴 글을 그대로 쓴다.
    if (pair && CURATED[pair.id] && (!mapped.address || mapped.description.length < MIN_INDEXED_DESCRIPTION)) continue;
    // 날짜·사진·위치는 한국어 쪽이 매일 갱신되므로, 짝이 있으면 그 값을 쓴다.
    const base = pair ?? mapped;
    items.set(mapped.id, finish({
      ...base,
      id: mapped.id,
      title,
      address: mapped.address,
      description: mapped.description,
      homepageUrl: mapped.homepageUrl ?? base.homepageUrl,
      telephone: mapped.telephone ?? base.telephone,
      visitInfo: visitInfo(record),
      updatedAt: mapped.updatedAt,
      ...API_SOURCE,
    }, pair, today));
  }

  const covered = new Set([...items.values()].map((item) => item.korean?.id));
  for (const [id, place] of Object.entries(CURATED)) {
    const pair = korean.get(id);
    if (!pair || covered.has(id)) continue;
    // 행사는 같은 id로 이듬해 일정이 올라온다. 회차가 바뀌면 옮겨 둔 글이 맞지 않으므로 빼고,
    // 이미 알려진 주소가 404가 되지 않게 날짜와 장소만 남긴 noindex 페이지로 둔다.
    const current = !place.eventStart || place.eventStart === pair.eventStartDate;
    const { title, address } = place;
    items.set(id, finish({ ...pair, title, address, description: current ? place.description : undefined, visitInfo: current ? visitInfo(place) : [], sourceName: CURATED_SOURCE }, pair, today));
  }
  return [...items.values()];
}

let cache: { today: string; items: EnglishItem[]; byId: Map<string, EnglishItem>; koreanPaths: Map<string, string>; pages: string[] } | undefined;

function load() {
  const today = koreaDateKey();
  if (cache?.today === today) return cache;
  const items = buildItems(today);
  const listed = items.filter((item) => item.indexable);
  // 색인되는 영문 페이지. 한국어 경로 → 영문 경로로 두어 hreflang과 사이트맵이 같은 목록을 쓴다.
  const shared = [
    "/", "/regions",
    ...(listed.some((item) => item.themeSlug === "events") ? ["/events"] : []),
    ...REGIONS.filter((region) => listed.filter((item) => item.regionSlug === region.slug).length >= MIN_ENGLISH_LIST).map((region) => "/regions/" + region.slug),
    ...THEMES.filter((theme) => listed.filter((item) => item.themeSlug === theme.slug).length >= MIN_ENGLISH_LIST).map((theme) => "/themes/" + theme.slug),
  ];
  const koreanPaths = new Map(shared.map((path) => [path, localPath(path, "en")]));
  for (const item of listed) if (item.korean) koreanPaths.set("/places/" + item.korean.id, "/en/places/" + item.id);
  cache = {
    today,
    items,
    byId: new Map(items.map((item) => [item.id, item])),
    koreanPaths,
    pages: [...shared.map((path) => localPath(path, "en")), ...listed.map((item) => "/en/places/" + item.id)],
  };
  return cache;
}

/** 목록에 싣는 장소: 색인 가능한 것만. */
export function getEnglishItems() {
  return load().items.filter((item) => item.indexable);
}

/** 끝난 행사와 설명이 짧은 장소까지, 페이지가 있는 모든 장소. */
export function getAllEnglishPlaces() {
  return load().items;
}

export function getEnglishPlace(id: string) {
  return load().byId.get(id);
}

export function getEnglishRegions() {
  const { koreanPaths } = load();
  const items = getEnglishItems();
  return REGIONS.filter((region) => koreanPaths.has("/regions/" + region.slug))
    .map((region) => ({ slug: region.slug, name: REGION_NAMES_EN[region.slug], items: items.filter((item) => item.regionSlug === region.slug) }));
}

export function getEnglishThemes() {
  const { koreanPaths } = load();
  const items = getEnglishItems();
  return THEMES.filter((theme) => koreanPaths.has("/themes/" + theme.slug))
    .map((theme) => ({ theme, items: items.filter((item) => item.themeSlug === theme.slug) }));
}

/** 색인 가능한 영문 페이지 경로 전체. 사이트맵이 쓴다. */
export function getEnglishPages() {
  return load().pages;
}

/** 한국어·영문 양쪽이 모두 색인되는 쌍이면 두 경로를 돌려준다. 어느 쪽 경로로 물어도 같다. */
export function languagePair(path: string) {
  const { koreanPaths, byId } = load();
  if (path !== "/en" && !path.startsWith("/en/")) {
    const en = koreanPaths.get(path);
    return en ? { ko: path, en } : undefined;
  }
  const id = path.match(/^\/en\/places\/(.+)$/)?.[1];
  const koreanId = id && byId.get(id)?.korean?.id;
  const ko = id ? koreanId && "/places/" + koreanId : path.slice(3) || "/";
  return ko && koreanPaths.get(ko) === path ? { ko, en: path } : undefined;
}
