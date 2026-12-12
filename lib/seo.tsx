import type { Metadata } from "next";
import { getSiteOrigin } from "@/lib/site-origin";

export { getSiteOrigin };

export function canonicalUrl(path: string) {
  const origin = getSiteOrigin();
  return origin ? new URL(path, origin).toString() : path;
}

export const SITE_NAME = "뽈뽈";

// 대표 사진이 없는 페이지를 공유할 때 미리보기에 쓰는 이미지. scripts/make-share-image.mjs로 만든다.
export const DEFAULT_SHARE_IMAGE = "/images/share.png";

export function pageMetadata(title: string, description: string, path: string, image?: string): Metadata {
  const canIndex = Boolean(getSiteOrigin());
  const text = description.replace(/\s+/g, " ").trim().slice(0, 160);
  const url = canonicalUrl(path);
  const images = [image ? { url: image } : { url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: SITE_NAME }];
  return {
    title,
    description: text,
    alternates: { canonical: url },
    robots: { index: canIndex, follow: canIndex },
    openGraph: { title, description: text, url, siteName: SITE_NAME, locale: "ko_KR", type: "website", images },
    twitter: { card: "summary_large_image", title, description: text, images: [image ?? DEFAULT_SHARE_IMAGE] },
  };
}

// TourAPI modifiedtime(YYYYMMDDhhmmss) 또는 YYYY-MM-DD를 Date로 바꾼다.
export function parseUpdatedAt(value?: string) {
  if (!value) return undefined;
  const m = value.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (!m) return undefined;
  const date = new Date(m[1] + "-" + m[2] + "-" + m[3] + "T00:00:00+09:00");
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function JsonLd({ data }: { data: object }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be raw script text; "<" is escaped so the data cannot close the tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

// 목록 페이지용 ItemList + BreadcrumbList.
export function listingJsonLd(name: string, items: { id: string; title: string }[], crumbs: { name: string; path: string }[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name,
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, url: canonicalUrl("/places/" + item.id) })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: canonicalUrl(crumb.path) })),
    },
  ];
}
