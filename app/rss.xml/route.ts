import { SITE_DESCRIPTION, SITE_NAME, canonicalUrl, clip, getSiteOrigin, parseUpdatedAt, placeDescription, placeTitle } from "@/lib/seo";
import { getAllTravelItems } from "@/lib/travel";

export const dynamic = "force-static";

const FEED_SIZE = 50;
const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 최근 바뀐 장소와 행사 피드. 네이버 서치어드바이저에 RSS로 제출해 새 정보를 빨리 수집하게 한다.
export async function GET() {
  // 주소가 정해지기 전에는 사이트맵처럼 비워 둔다.
  const items = getSiteOrigin()
    ? (await getAllTravelItems()).toSorted((a, b) => (parseUpdatedAt(b.updatedAt)?.getTime() || 0) - (parseUpdatedAt(a.updatedAt)?.getTime() || 0)).slice(0, FEED_SIZE)
    : [];
  const entries = items.map((item) => {
    const url = escapeXml(canonicalUrl("/places/" + item.id));
    const date = parseUpdatedAt(item.updatedAt)?.toUTCString();
    return "<item><title>" + escapeXml(placeTitle(item)) + "</title><link>" + url + "</link><guid>" + url + "</guid>"
      + (date ? "<pubDate>" + date + "</pubDate>" : "")
      + "<description>" + escapeXml(clip(placeDescription(item), 300)) + "</description></item>";
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
    + "<title>" + SITE_NAME + "</title><link>" + canonicalUrl("/") + "</link><description>" + escapeXml(SITE_DESCRIPTION) + "</description><language>ko</language>"
    + '<atom:link href="' + canonicalUrl("/rss.xml") + '" rel="self" type="application/rss+xml" />'
    + entries.join("\n") + "</channel></rss>\n";
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
