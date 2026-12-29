import curatedData from "@/data/en-curated.json";
import snapshotData from "@/data/kto-snapshot-en.json";
import { localPath } from "@/lib/format";
import { getAllTravelItems, getEndedEventItems, getListedThemes, getRegion, inRegion, isEnded, type KtoRecord, mapApiRecord, plainText, REGIONS, type TravelItem } from "@/lib/travel";

// 영문 장소는 두 곳에서 온다. 영문 제목과 설명이 둘 다 있는 장소만 페이지가 된다.
// 1. data/kto-snapshot-en.json: TourAPI 영문 서비스 수집본(scripts/fetch-english-data.mjs). 우선한다.
// 2. data/en-curated.json: 한국어 스냅샷의 사실만 직접 옮긴 소수. 수집본이 비어 있어도 영문판이 서게 한다.
/** korean: 짝이 되는 한국어 장소. 표지판이나 택시에서 보여 줄 한국어 이름과 주소로도 쓴다. */
export type EnglishItem = TravelItem & { ended: boolean; indexable: boolean; korean?: TravelItem };
type Facts = { hours?: string; closed?: string; fee?: string };
type CuratedPlace = Facts & { title: string; address: string; description: string; eventStart?: string };
type EnglishRecord = KtoRecord & Facts & { pageId: string; koId?: string; areacode?: string; title: string; overview?: string };

const CURATED = curatedData as Record<string, CuratedPlace>;
const SNAPSHOT = (snapshotData as { places: Record<string, EnglishRecord> }).places;
// 이보다 짧은 설명은 검색 결과에 올릴 만큼 내용이 없다고 보고 noindex로 둔다.
const MIN_INDEXED_DESCRIPTION = 120;
// 색인 가능한 장소가 이보다 적은 지역·테마는 영문 목록 페이지를 만들지 않는다.
const MIN_ENGLISH_LIST = 3;

// 영문 API 글에는 HTML 문자 참조가 섞여 온다. 태그는 plainText가 지운다.
const ENTITIES = new Map(Object.entries({ quot: '"', "#39": "'", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…", middot: "·" }));
const decode = (text = "") => text.replace(/&(#39|[a-z]+);/g, (whole, name) => ENTITIES.get(name) ?? whole);

const visitInfo = ({ hours, closed, fee }: Facts) => Object.entries({ Hours: hours, Closed: closed, Admission: fee }).flatMap(([label, text]) => (text ? { label, value: plainText(decode(text)) } : []));

const isThin = (item: { address?: string; description?: string }) => !item.address || (item.description?.length || 0) < MIN_INDEXED_DESCRIPTION;

function finish(item: TravelItem, korean?: TravelItem): EnglishItem {
  const ended = isEnded(item);
  return { ...item, regionName: getRegion(item.regionSlug).en, ended, indexable: !ended && !isThin(item), korean };
}

const korean = new Map([...getAllTravelItems(), ...getEndedEventItems()].map((item) => [item.id, item]));

const collected = Object.values(SNAPSHOT).flatMap((record) => {
  const pair = korean.get(record.koId ?? "");
  const region = REGIONS.find((entry) => (pair ? entry.slug === pair.regionSlug : entry.areaCode === record.areacode));
  const mapped = region && mapApiRecord({ ...record, title: decode(record.title), overview: decode(record.overview), contentid: record.pageId }, region);
  // "Gyeongbokgung Palace (경복궁)"에서 한국어 이름은 따로 보여 주므로 제목에서 뺀다.
  const title = mapped?.title.replace(/\s*\([^()]*[가-힣][^()]*\)/g, "").trim();
  if (!mapped?.description || !title || /[가-힣]/.test(title)) return [];
  // 수집본이 색인하기에 부족하면 직접 옮긴 글을 그대로 쓴다.
  if (pair && CURATED[pair.id] && isThin(mapped)) return [];
  // 날짜·사진·위치는 한국어 쪽이 매일 갱신되므로, 짝이 있으면 그 값을 쓴다.
  const base = pair ?? mapped;
  const { id, address, description, updatedAt, homepageUrl = base.homepageUrl, telephone = base.telephone } = mapped;
  const source = { sourceName: "Korea Tourism Organization TourAPI", sourceUrl: "https://www.data.go.kr/data/15101753/openapi.do" };
  return finish({ ...base, id, title, address, description, updatedAt, homepageUrl, telephone, visitInfo: visitInfo(record), ...source }, pair);
});

const covered = new Set(collected.map((item) => item.korean?.id));
const translated = Object.entries(CURATED).flatMap(([id, place]) => {
  const pair = korean.get(id);
  if (!pair || covered.has(id)) return [];
  // 행사는 같은 id로 이듬해 일정이 올라온다. 회차가 바뀌면 옮겨 둔 글이 맞지 않으므로 빼고,
  // 이미 알려진 주소가 404가 되지 않게 날짜와 장소만 남긴 noindex 페이지로 둔다.
  const current = !place.eventStart || place.eventStart === pair.eventStartDate;
  const { title, address } = place;
  return finish({ ...pair, title, address, description: current ? place.description : undefined, visitInfo: current ? visitInfo(place) : [], sourceName: "Korea Tourism Organization (translated from Korean)" }, pair);
});

const all = [...collected, ...translated];
const listed = all.filter((item) => item.indexable);
const regions = REGIONS.map((region) => ({ slug: region.slug, name: region.en, items: inRegion(listed, region.slug) })).filter((region) => region.items.length >= MIN_ENGLISH_LIST);
const themes = getListedThemes(listed, MIN_ENGLISH_LIST);

/** 목록에 싣는 장소: 색인 가능한 것만. */
export const getEnglishItems = () => listed;
/** 끝난 행사와 설명이 짧은 장소까지, 페이지가 있는 모든 장소. */
export const getAllEnglishPlaces = () => all;
export const getEnglishPlace = (id: string) => all.find((item) => item.id === id);
export const getEnglishRegions = () => regions;
export const getEnglishThemes = () => themes;

const shared = [
  "/", "/regions", ...(listed.some((item) => item.themeSlug === "events") ? ["/events"] : []),
  ...regions.map(({ slug }) => "/regions/" + slug), ...themes.map(({ theme }) => "/themes/" + theme.slug),
];
const toEnglish = new Map([
  ...shared.map((path) => [path, localPath(path, "en")] as const),
  ...listed.flatMap((item) => (item.korean ? [["/places/" + item.korean.id, "/en/places/" + item.id] as const] : [])),
]);
const toKorean = new Map([...toEnglish].map(([ko, en]) => [en, ko]));
const pages = [...shared.map((path) => localPath(path, "en")), ...listed.map((item) => "/en/places/" + item.id)];

/** 색인 가능한 영문 페이지 경로 전체. */
export const getEnglishPages = () => pages;

/** 한국어·영문 양쪽이 모두 색인되는 쌍이면 두 경로를 돌려준다. 어느 쪽 경로로 물어도 같다. */
export function languagePair(path: string) {
  const ko = toKorean.get(path) ?? path;
  const en = toEnglish.get(ko);
  return en ? { ko, en } : undefined;
}
