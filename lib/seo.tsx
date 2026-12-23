import type { Metadata } from "next";
import { type Locale, localPath, periodEn, SITE_NAME_EN } from "@/lib/en-labels";
import { languagePair } from "@/lib/en-travel";
import { getSiteOrigin } from "@/lib/site-origin";
import { cityName, eventPeriod, getRegion, type ThemeSlug, type TravelItem } from "@/lib/travel";

export { getSiteOrigin };

export function canonicalUrl(path: string) {
  const origin = getSiteOrigin();
  return origin ? new URL(path, origin).toString() : path;
}

export const SITE_NAME = "뽈뽈";
export const SITE_DESCRIPTION = "한국관광공사 TourAPI 정보를 바탕으로 지역과 테마별 국내 여행지와 행사를 소개합니다.";

// 대표 사진이 없는 페이지를 공유할 때 미리보기에 쓰는 이미지. scripts/make-share-image.mjs로 만든다.
export const DEFAULT_SHARE_IMAGE = "/images/share.png";

// 사람들이 실제로 검색하는 짧은 말로 테마를 부른다. 제목과 요약에 쓴다.
const THEME_SEARCH_LABELS: Record<ThemeSlug, string> = {
  nature: "자연 명소",
  culture: "역사·문화 명소",
  outdoor: "야외 활동",
  courses: "여행 코스",
  food: "음식점",
  events: "축제·행사",
};

export function themeSearchLabel(slug: ThemeSlug) {
  return THEME_SEARCH_LABELS[slug];
}

// 검색 결과 설명은 길면 잘리므로, 낱말 중간이 아닌 곳에서 끊는다.
export function clip(input: string, max = 155) {
  const text = input.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > max / 2 ? cut.slice(0, space) : cut) + "…";
}

export function robotsMeta(canIndex = Boolean(getSiteOrigin())): Metadata["robots"] {
  // 큰 사진 미리보기와 긴 인용을 허용해 검색 결과와 AI 요약에 내용이 충분히 실리게 한다.
  return canIndex
    ? { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 }
    : { index: false, follow: false };
}

// 같은 내용의 한국어·영문 페이지를 서로 가리킨다. 둘 중 하나라도 색인되지 않으면 넣지 않는다.
// 한국어도 영어도 아닌 방문자는 방한 외국인일 가능성이 커 x-default는 영문으로 둔다.
function languageAlternates(url: string) {
  const pair = languagePair(url);
  if (!pair) return undefined;
  return { ko: canonicalUrl(pair.ko), en: canonicalUrl(pair.en), "x-default": canonicalUrl(pair.en) };
}

/** path는 두 언어 모두 "/en"을 뺀 경로다. */
export function pageMetadata(title: string, description: string, path: string, image?: string, locale: Locale = "ko"): Metadata {
  const text = clip(description);
  const localized = localPath(path, locale);
  const url = canonicalUrl(localized);
  const siteName = locale === "en" ? SITE_NAME_EN : SITE_NAME;
  const images = [image ? { url: image, alt: title } : { url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: siteName }];
  return {
    title,
    description: text,
    alternates: {
      canonical: url,
      languages: languageAlternates(localized),
      types: locale === "ko" ? { "application/rss+xml": canonicalUrl("/rss.xml") } : undefined,
    },
    robots: robotsMeta(),
    openGraph: { title, description: text, url, siteName, locale: locale === "en" ? "en_US" : "ko_KR", type: "website", images },
    twitter: { card: "summary_large_image", title, description: text, images: [image ?? DEFAULT_SHARE_IMAGE] },
  };
}

// 이름이 같은 장소가 지역마다 있어, 제목에 시·군·구까지 넣어 구분한다.
export function placeTitle(item: TravelItem) {
  const where = [getRegion(item.regionSlug)?.shortName || item.regionName, cityName(item)].filter(Boolean).join(" ");
  const kind = item.themeSlug === "events" ? "행사 일정" : item.themeSlug === "food" ? "음식점 정보" : item.themeSlug === "courses" ? "여행 코스" : "여행 정보";
  return item.title + " - " + (where ? where + " " : "") + kind;
}

// 언제·어디를 먼저 답하고 소개글을 잇는다.
export function placeDescription(item: TravelItem) {
  const facts = [eventPeriod(item), item.address].filter(Boolean).join(" · ");
  return [facts, item.description].filter(Boolean).join(". ") || item.title + "의 관광 정보를 확인해 보세요.";
}

// 영문 주소의 시·군, 없으면 구("Bundang-gu, Seongnam-si, Gyeonggi-do" → "Seongnam-si", "Yongsan-gu, Seoul" → "Yongsan-gu").
export function districtEn(item: TravelItem) {
  return (item.address?.match(/\b[A-Z][a-z]+-(?:si|gun)\b/) ?? item.address?.match(/\b[A-Z][a-z]+-gu\b/))?.[0];
}

export function placeTitleEn(item: TravelItem) {
  const where = [districtEn(item), item.regionName].filter(Boolean).join(", ");
  const kind = item.themeSlug === "events" ? "Dates & Location" : item.visitInfo?.some((fact) => fact.label === "Hours") ? "Hours & Address" : "Visitor Guide";
  return item.title + ", " + where + " – " + kind;
}

export function placeDescriptionEn(item: TravelItem) {
  const hours = item.visitInfo?.find((fact) => fact.label === "Hours")?.value;
  const facts = [periodEn(item), hours && hours.length <= 60 ? hours : "", item.address].filter(Boolean).join(" · ");
  return [facts, item.description].filter(Boolean).join(". ");
}

// TourAPI modifiedtime(YYYYMMDDhhmmss) 또는 YYYY-MM-DD를 Date로 바꾼다.
export function parseUpdatedAt(value?: string) {
  if (!value) return undefined;
  const m = value.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (!m) return undefined;
  const date = new Date(m[1] + "-" + m[2] + "-" + m[3] + "T00:00:00+09:00");
  return Number.isNaN(date.getTime()) ? undefined : date;
}

// 목록 페이지는 담긴 장소 중 가장 최근 수정일을 알려, 바뀐 목록부터 다시 수집하게 한다.
export function latestUpdate(items: TravelItem[]) {
  const times = items.flatMap((item) => parseUpdatedAt(item.updatedAt)?.getTime() ?? []);
  return times.length ? new Date(Math.max(...times)) : undefined;
}

export function JsonLd({ data }: { data: object }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be raw script text; "<" is escaped so the data cannot close the tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

type Crumb = { name: string; path: string };

const websiteId = () => canonicalUrl("/") + "#website";
const organizationId = () => canonicalUrl("/") + "#organization";

const LANGUAGE: Record<Locale, string> = { ko: "ko-KR", en: "en" };

function breadcrumb(crumbs: Crumb[], locale: Locale) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: locale === "en" ? "Home" : "홈", path: "/" }, ...crumbs].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: canonicalUrl(localPath(crumb.path, locale)) })),
  };
}

export function homeJsonLdEn(description: string) {
  const url = canonicalUrl("/en");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": organizationId(), name: SITE_NAME_EN, alternateName: SITE_NAME, url: canonicalUrl("/"), logo: canonicalUrl("/icon.png") },
      { "@type": "WebPage", "@id": url, url, name: SITE_NAME_EN, inLanguage: "en", description, isPartOf: { "@id": websiteId() }, publisher: { "@id": organizationId() } },
    ],
  };
}

export function homeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": organizationId(), name: SITE_NAME, url: canonicalUrl("/"), logo: canonicalUrl("/icon.png") },
      { "@type": "WebSite", "@id": websiteId(), name: SITE_NAME, url: canonicalUrl("/"), inLanguage: "ko-KR", description: SITE_DESCRIPTION, publisher: { "@id": organizationId() } },
    ],
  };
}

// 목록 페이지용 CollectionPage(ItemList) + BreadcrumbList. crumbs의 마지막이 현재 페이지다.
export function listingJsonLd({ name, description, entries, crumbs, modified, locale = "ko" }: { name: string; description?: string; entries: Crumb[]; crumbs: Crumb[]; modified?: Date; locale?: Locale }) {
  const url = canonicalUrl(localPath(crumbs[crumbs.length - 1].path, locale));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name,
        description,
        inLanguage: LANGUAGE[locale],
        isPartOf: { "@id": websiteId() },
        dateModified: modified?.toISOString(),
        mainEntity: {
          "@type": "ItemList",
          name,
          numberOfItems: entries.length,
          itemListElement: entries.map((entry, index) => ({ "@type": "ListItem", position: index + 1, name: entry.name, url: canonicalUrl(localPath(entry.path, locale)) })),
        },
      },
      breadcrumb(crumbs, locale),
    ],
  };
}

export function placeEntries(items: { id: string; title: string }[]): Crumb[] {
  return items.map((item) => ({ name: item.title, path: "/places/" + item.id }));
}

function placeType(item: TravelItem) {
  if (item.contentTypeId === "15") return "Event";
  if (item.contentTypeId === "25") return "TouristTrip";
  if (item.contentTypeId === "39") return "FoodEstablishment";
  return "TouristAttraction";
}

const isoDate = (v?: string) => (v && v.length === 8 ? v.slice(0, 4) + "-" + v.slice(4, 6) + "-" + v.slice(6, 8) : undefined);

export function placeJsonLd(item: TravelItem, locale: Locale = "ko") {
  const en = locale === "en";
  const url = canonicalUrl(localPath("/places/" + item.id, locale));
  const type = placeType(item);
  const address = item.address
    ? { "@type": "PostalAddress", addressCountry: "KR", addressRegion: item.regionName, addressLocality: en ? districtEn(item) : cityName(item), streetAddress: item.address }
    : undefined;
  const geo = item.location ? { "@type": "GeoCoordinates", latitude: item.location.lat, longitude: item.location.lng } : undefined;
  // 화면에 보이는 사진만 싣는다. 이용조건이 확인되지 않은 사진은 화면에도 없다.
  const photos = item.photos?.length ? item.photos.slice(0, 8).map((photo) => photo.url) : item.imageUrl && item.imageLicense ? [item.imageUrl] : undefined;
  const common = { "@type": type, "@id": url + "#place", name: item.title, description: item.description, image: photos, url, sameAs: item.homepageUrl };
  // Event와 TouristTrip에는 주소·좌표·전화 속성이 없어 schema.org가 허용하는 자리에 나눠 넣는다.
  const entity = type === "Event"
    ? {
      ...common,
      startDate: isoDate(item.eventStartDate),
      endDate: isoDate(item.eventEndDate),
      location: address || geo ? { "@type": "Place", name: item.address || item.regionName, address, geo } : undefined,
    }
    : type === "TouristTrip"
      ? common
      : { ...common, address, geo, telephone: item.telephone };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: en ? placeTitleEn(item) : placeTitle(item),
        inLanguage: LANGUAGE[locale],
        isPartOf: { "@id": websiteId() },
        dateModified: parseUpdatedAt(item.updatedAt)?.toISOString(),
        mainEntity: { "@id": url + "#place" },
        citation: { "@type": "CreativeWork", name: item.sourceName, url: item.sourceUrl },
      },
      entity,
      breadcrumb([
        { name: en ? "Regions" : "지역별", path: "/regions" },
        ...(item.regionSlug && (!en || languagePair("/regions/" + item.regionSlug)) ? [{ name: item.regionName, path: "/regions/" + item.regionSlug }] : []),
        { name: item.title, path: "/places/" + item.id },
      ], locale),
    ],
  };
}
