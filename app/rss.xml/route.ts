import { parseDate } from "@/lib/format";
import { canonicalUrl, clip, placeDescription, placeTitle, SITE, SITE_DESCRIPTION } from "@/lib/seo";
import { getSiteOrigin } from "@/lib/site-origin";
import { getAllTravelItems } from "@/lib/travel";

export const dynamic = "force-static";

const tag = (name: string, text = "") => (text ? "<" + name + ">" + text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</" + name + ">" : "");

/** 최근 바뀐 장소와 행사 50곳. 네이버 서치어드바이저에 제출해 새 정보를 빨리 수집하게 한다. 배포 주소가 없으면 비워 둔다. */
export function GET() {
  const day = ({ updatedAt = "" }) => updatedAt.slice(0, 8);
  const recent = getSiteOrigin() ? getAllTravelItems().toSorted((a, b) => day(b).localeCompare(day(a))).slice(0, 50) : [];
  const entries = recent.map((item) => {
    const url = canonicalUrl("/places/" + item.id);
    return "<item>" + tag("title", placeTitle(item)) + tag("link", url) + tag("guid", url) + tag("pubDate", parseDate(item.updatedAt)?.toUTCString()) + tag("description", clip(placeDescription(item), 300)) + "</item>";
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
    + tag("title", SITE.ko.name) + tag("link", canonicalUrl("/")) + tag("description", SITE_DESCRIPTION) + tag("language", "ko")
    + '<atom:link href="' + canonicalUrl("/rss.xml") + '" rel="self" type="application/rss+xml" />' + entries.join("\n") + "</channel></rss>\n";
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
