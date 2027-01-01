import type { Metadata } from "next";
import { languagePair } from "@/lib/en-travel";
import { eventPeriod, formatDate, type Locale, localPath, parseDate, periodEn } from "@/lib/format";
import { getSiteOrigin } from "@/lib/site-origin";
import { cityName, getRegion, type TravelItem } from "@/lib/travel";

export const SITE = {
  ko: { name: "뽈뽈", title: "뽈뽈 | 국내 여행지 탐색", description: "지역과 테마로 국내 여행지와 행사를 가볍게 둘러보세요.", openGraph: "ko_KR", language: "ko-KR", home: "홈", regions: "지역별" },
  en: { name: "Bbolbbol", title: "Bbolbbol | Korea Travel Guide", description: "Places to visit and festivals in Korea, from official Korea Tourism Organization data.", openGraph: "en_US", language: "en", home: "Home", regions: "Regions" },
};
export const SITE_DESCRIPTION = "한국관광공사 TourAPI 정보를 바탕으로 지역과 테마별 국내 여행지와 행사를 소개합니다.";

export const canonicalUrl = (path: string) => (getSiteOrigin() ? new URL(path, getSiteOrigin() as string).href : path);

/** 검색 결과 설명은 길면 잘리므로, 낱말 중간이 아닌 곳에서 끊는다. */
export function clip(input: string, max = 155) {
  const text = input.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > max / 2 ? cut.slice(0, space) : cut) + "…";
}

// 큰 사진 미리보기와 긴 인용을 허용해 검색 결과와 AI 요약에 내용이 충분히 실리게 한다. 배포 주소가 없으면 색인을 막는다.
const robots = (): Metadata["robots"] => (getSiteOrigin() ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } : { index: false, follow: false });
export const NOINDEX: Metadata["robots"] = { index: false, follow: true };

// 대표 사진이 없는 페이지를 공유할 때 미리보기에 쓰는 이미지. scripts/make-share-image.mjs로 만든다.
const SHARE_IMAGE = "/images/share.png";

function sharing(locale: Locale, extra: { title?: string; description?: string; url?: string }, image?: string): Metadata {
  const { name, openGraph } = SITE[locale];
  const images = [image ? { url: image, alt: extra.title } : { url: SHARE_IMAGE, width: 1200, height: 630, alt: name }];
  const { url, ...text } = extra;
  return {
    robots: robots(),
    openGraph: { ...text, url, siteName: name, locale: openGraph, type: "website", images },
    twitter: { ...text, card: "summary_large_image", images: [image ?? SHARE_IMAGE] },
  };
}

// Bing Webmaster Tools 소유 확인. 공개되는 값이고, 지우면 확인이 풀린다.
const BING_SITE_VERIFICATION = "D2F0DF72E0EC7B5C0F8738DCA6C53A4A";

/** 루트 레이아웃의 기본값. 검색엔진 소유 확인 코드는 빌드 환경변수로 넣는다. */
export function rootMetadata(locale: Locale): Metadata {
  const { name, title, description } = SITE[locale];
  const naver = process.env.NAVER_SITE_VERIFICATION?.trim();
  return {
    metadataBase: getSiteOrigin() ? new URL(getSiteOrigin() as string) : undefined,
    title: { default: title, template: "%s | " + name },
    description,
    ...sharing(locale, {}),
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined, other: { "msvalidate.01": BING_SITE_VERIFICATION, ...(naver ? { "naver-site-verification": naver } : {}) } },
  };
}

/** path는 두 언어 모두 "/en"을 뺀 경로다. */
export function pageMetadata(title: string, input: string, path: string, image?: string, locale: Locale = "ko"): Metadata {
  const description = clip(input);
  const url = canonicalUrl(localPath(path, locale));
  // 같은 내용의 두 언어 페이지를 서로 가리킨다. 둘 중 하나라도 색인되지 않으면 넣지 않는다.
  // 한국어도 영어도 아닌 방문자는 방한 외국인일 가능성이 커 x-default는 영문으로 둔다.
  const pair = languagePair(localPath(path, locale));
  const languages = pair && { ko: canonicalUrl(pair.ko), en: canonicalUrl(pair.en), "x-default": canonicalUrl(pair.en) };
  const types = locale === "ko" ? { "application/rss+xml": canonicalUrl("/rss.xml") } : undefined;
  return { title, description, alternates: { canonical: url, languages, types }, ...sharing(locale, { title, description, url }, image) };
}

const join = (parts: (string | undefined)[], separator: string) => parts.filter(Boolean).join(separator);

/** 이름이 같은 장소가 지역마다 있어, 제목에 시·군·구까지 넣어 구분한다. */
export function placeTitle(item: TravelItem) {
  const kind = { events: "행사 일정", food: "음식점 정보", courses: "여행 코스", nature: "", culture: "", outdoor: "" }[item.themeSlug] || "여행 정보";
  return item.title + " - " + join([getRegion(item.regionSlug).shortName, cityName(item), kind], " ");
}

/** 언제·어디를 먼저 답하고 소개글을 잇는다. */
export const placeDescription = (item: TravelItem) => join([join([eventPeriod(item), item.address], " · "), item.description], ". ");

/** 영문 주소의 시·군, 없으면 구("Bundang-gu, Seongnam-si, Gyeonggi-do" → "Seongnam-si"). */
export const districtEn = ({ address = "" }: TravelItem) => (address.match(/\b[A-Z][a-z]+-(?:si|gun)\b/) ?? address.match(/\b[A-Z][a-z]+-gu\b/))?.[0];

const hoursEn = (item: TravelItem) => item.visitInfo?.find((fact) => fact.label === "Hours")?.value;

export function placeTitleEn(item: TravelItem) {
  const kind = item.themeSlug === "events" ? "Dates & Location" : hoursEn(item) ? "Hours & Address" : "Visitor Guide";
  return join([item.title, districtEn(item), item.regionName], ", ") + " – " + kind;
}

export function placeDescriptionEn(item: TravelItem) {
  const hours = hoursEn(item) ?? "";
  return join([join([periodEn(item), hours.length <= 60 ? hours : "", item.address], " · "), item.description], ". ");
}

/** 목록 페이지는 담긴 장소 중 가장 최근 수정일을 알려, 바뀐 목록부터 다시 수집하게 한다. */
export const latestUpdate = (items: TravelItem[]) => parseDate(items.map((item) => item.updatedAt || "").sort().at(-1));

// ── 구조화 데이터(JSON-LD) ──

/** path는 pageMetadata처럼 "/en"을 뺀 경로다. */
export type Crumb = { name: string; path: string };

const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });
const websiteId = () => canonicalUrl("/") + "#website";
const organizationId = () => canonicalUrl("/") + "#organization";
const listItems = (entries: Crumb[], key: "item" | "url", locale: Locale) => entries.map(({ name, path }, index) => ({ "@type": "ListItem", position: index + 1, name, [key]: canonicalUrl(localPath(path, locale)) }));
const breadcrumb = (crumbs: Crumb[], locale: Locale) => ({ "@type": "BreadcrumbList", itemListElement: listItems([{ name: SITE[locale].home, path: "/" }, ...crumbs], "item", locale) });

export function homeJsonLd(locale: Locale, description: string) {
  const { name, language: inLanguage } = SITE[locale];
  const publisher = { "@id": organizationId() };
  const organization = { "@type": "Organization", "@id": organizationId(), name, alternateName: locale === "en" ? SITE.ko.name : undefined, url: canonicalUrl("/"), logo: canonicalUrl("/icon.png") };
  const url = canonicalUrl(localPath("/", locale));
  return graph(organization, locale === "en"
    ? { "@type": "WebPage", "@id": url, url, name, inLanguage, description, isPartOf: { "@id": websiteId() }, publisher }
    : { "@type": "WebSite", "@id": websiteId(), name, url, inLanguage, description, publisher });
}

/** 목록 페이지용 CollectionPage(ItemList) + BreadcrumbList. crumbs의 마지막이 현재 페이지다. */
export function listingJsonLd({ name, description, entries, crumbs, modified, locale }: { name: string; description?: string; entries: Crumb[]; crumbs: Crumb[]; modified?: Date; locale: Locale }) {
  const url = canonicalUrl(localPath(crumbs[crumbs.length - 1].path, locale));
  return graph({
    "@type": "CollectionPage", "@id": url, url, name, description, inLanguage: SITE[locale].language, isPartOf: { "@id": websiteId() }, dateModified: modified,
    mainEntity: { "@type": "ItemList", name, numberOfItems: entries.length, itemListElement: listItems(entries, "url", locale) },
  }, breadcrumb(crumbs, locale));
}

/** 장소의 상위 경로. 영문 지역 페이지는 장소가 적으면 없으므로, 있을 때만 잇는다. */
export function placeCrumbs(item: TravelItem, locale: Locale): Crumb[] {
  const region = "/regions/" + item.regionSlug;
  return [
    { name: SITE[locale].regions, path: "/regions" },
    ...(locale === "ko" || languagePair(region) ? [{ name: item.regionName, path: region }] : []),
    { name: item.title, path: "/places/" + item.id },
  ];
}

function placeEntity(item: TravelItem, locale: Locale) {
  const { address: streetAddress, location, contentTypeId, title: name, description, imageUrl, imageLicense, telephone } = item;
  const url = canonicalUrl(localPath("/places/" + item.id, locale));
  // 화면에 보이는 사진만 싣는다. 이용조건이 확인되지 않은 사진은 화면에도 없다.
  const common = { "@id": url + "#place", name, description, image: imageUrl && imageLicense ? [imageUrl] : undefined, url, sameAs: item.homepageUrl };
  const address = streetAddress && { "@type": "PostalAddress", addressCountry: "KR", addressRegion: item.regionName, addressLocality: locale === "en" ? districtEn(item) : cityName(item), streetAddress };
  const geo = location && { "@type": "GeoCoordinates", latitude: location.lat, longitude: location.lng };
  // Event와 TouristTrip에는 주소·좌표·전화 속성이 없어 schema.org가 허용하는 자리에 나눠 넣는다.
  if (contentTypeId === "25") return { "@type": "TouristTrip", ...common };
  if (contentTypeId !== "15") return { "@type": contentTypeId === "39" ? "FoodEstablishment" : "TouristAttraction", ...common, address, geo, telephone };
  const [startDate, endDate] = [item.eventStartDate, item.eventEndDate].map((key) => (key ? formatDate(key, "-") : undefined));
  return { "@type": "Event", ...common, startDate, endDate, location: address || geo ? { "@type": "Place", name: streetAddress || item.regionName, address, geo } : undefined };
}

export function placeJsonLd(item: TravelItem, locale: Locale = "ko") {
  const url = canonicalUrl(localPath("/places/" + item.id, locale));
  return graph({
    "@type": "WebPage", "@id": url, url, name: locale === "en" ? placeTitleEn(item) : placeTitle(item), inLanguage: SITE[locale].language, isPartOf: { "@id": websiteId() },
    dateModified: parseDate(item.updatedAt), mainEntity: { "@id": url + "#place" }, citation: { "@type": "CreativeWork", name: item.sourceName, url: item.sourceUrl },
  }, placeEntity(item, locale), breadcrumb(placeCrumbs(item, locale), locale));
}
