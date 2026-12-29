// 배포로 바뀐 페이지를 IndexNow에 알린다. 한 번 보내면 네이버와 Bing 등 참여 검색엔진이 함께 받는다(구글은 참여하지 않는다).
//
//   SITE_URL=https://… node scripts/notify-indexnow.mjs <배포 전 sitemap.xml>
//
// 배포가 끝나 사이트맵이 달라질 때까지 기다렸다가, 새로 생기거나 수정일·사진이 바뀐 주소와 빠진 주소를 보낸다.
// 빠진 주소(끝난 행사)는 다시 읽어야 noindex를 보고 검색 결과에서 내린다. 바뀌지 않은 주소는 보내지 않는다(IndexNow 규칙).
import { readFile } from "node:fs/promises";

// 비밀이 아니다. 사이트 주인임을 보이려고 public/<KEY>.txt로 공개한다.
const KEY = "dc5b232e5812ef6f1f0538b07a8f746c";
const POLL_SECONDS = 20;
const MAX_POLLS = 45; // 15분
const MAX_URLS = 10000; // 요청 하나에 담을 수 있는 수

const origin = new URL(process.env.SITE_URL).origin;
const parse = (xml) => new Map([...xml.matchAll(/<url>.*?<loc>(.*?)<\/loc>.*?<\/url>/gs)].map(([entry, url]) => [url, entry]).filter(([url]) => URL.parse(url)?.origin === origin));

async function liveSitemap() {
  try {
    const response = await fetch(origin + "/sitemap.xml?t=" + Date.now(), { signal: AbortSignal.timeout(30000) });
    if (response.ok) return parse(await response.text());
    console.warn("sitemap.xml: HTTP " + response.status);
  } catch (error) {
    console.warn("sitemap.xml: " + error.message);
  }
  return new Map();
}

const before = parse(await readFile(process.argv[2], "utf8"));
if (!before.size) throw new Error("배포 전 사이트맵이 비어 있습니다.");

let changed = [];
for (let poll = 0; poll < MAX_POLLS && !changed.length; poll++) {
  if (poll) await new Promise((resolve) => setTimeout(resolve, POLL_SECONDS * 1000));
  const after = await liveSitemap();
  // 비어 있으면 읽지 못했거나 SITE_URL이 없거나 다르게 빌드된 것이다. 모든 페이지가 사라졌다고 알리지 않는다.
  if (after.size) changed = [...new Set([...after.keys(), ...before.keys()])].filter((url) => after.get(url) !== before.get(url));
}

if (!changed.length) {
  console.log("바뀐 페이지가 없습니다.");
} else {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(origin).host, key: KEY, urlList: changed.slice(0, MAX_URLS) }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("IndexNow HTTP " + response.status + ": " + (await response.text()).slice(0, 300));
  console.log("IndexNow에 " + changed.length + "개 주소를 알렸습니다(HTTP " + response.status + ").\n" + changed.slice(0, 20).join("\n"));
}
