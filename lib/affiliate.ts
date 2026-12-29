import { getRegion } from "@/lib/travel";

// 한국어판: 세시간전(3hoursahead) 제휴 링크. 지역별 숙소와 투어 주소는 data/regions.json에 있다.
export const STAY_URL = process.env.AFFILIATE_URL?.trim() || "https://3ha.in/r/887679";
export const RENTAL_URL = "https://3ha.in/r/887942";

// 영문판: 제휴 ID가 나오기 전까지는 추적값 없는 일반 주소로 연결된다. 승인되면 빌드 환경변수만 넣는다.
//   AFFILIATE_AGODA / AFFILIATE_TRIPCOM / AFFILIATE_KLOOK 값은 둘 중 하나:
//   - 주소 뒤에 붙일 추적값:  cid=1234567
//   - {url}이 든 전환 주소:   https://affiliate.example/redirect?aid=1&k_site={url}
//   EN_TOURS_PARTNER=klook   투어 링크를 Trip.com 대신 Klook으로 (켜기 전에 검색 주소를 브라우저로 열어 볼 것)
//   EN_AFFILIATES=off        영문판 제휴 영역 전체 숨김
const PARTNERS = {
  agoda: { name: "Agoda", tracking: process.env.AFFILIATE_AGODA },
  tripcom: { name: "Trip.com", tracking: process.env.AFFILIATE_TRIPCOM },
  klook: { name: "Klook", tracking: process.env.AFFILIATE_KLOOK },
};

export function trackedUrl(destination: string, tracking = "") {
  const wraps = tracking.includes("{url}");
  const address = wraps ? tracking.trim().replaceAll("{url}", encodeURIComponent(destination)) : destination;
  if (!URL.canParse(address)) return destination;
  const url = new URL(address);
  if (wraps) return url.protocol === "https:" ? url.href : destination;
  for (const [key, value] of new URLSearchParams(tracking.trim())) url.searchParams.set(key, value);
  return tracking.trim() ? url.href : destination;
}

function offer(kind: "tours" | "stay" | "transport", partner: keyof typeof PARTNERS, label: string, destination: string) {
  return { kind, partner, partnerName: PARTNERS[partner].name, label, href: trackedUrl(destination, PARTNERS[partner].tracking) };
}
export type Offer = ReturnType<typeof offer>;

/** 페이지 성격에 맞는 영문판 제휴 링크. 한 페이지에 최대 두 개다. */
export function englishOffers({ regionSlug, regionName, district = "", isEvent }: { regionSlug?: string; regionName?: string; district?: string; isEvent?: boolean }): Offer[] {
  if (process.env.EN_AFFILIATES === "off") return [];
  const train = offer("transport", "tripcom", "KTX train tickets", "https://www.trip.com/trains/korail/");
  if (!regionSlug || !regionName) return [train];

  const label = "Tours & tickets in " + regionName;
  const tours = process.env.EN_TOURS_PARTNER === "klook"
    ? offer("tours", "klook", label, "https://www.klook.com/en-US/search/result/?query=" + encodeURIComponent(regionName))
    : offer("tours", "tripcom", label, "https://www.trip.com/things-to-do/list?keyword=" + encodeURIComponent(regionName));
  // 도 지역(대표 도시가 "Suwon-si" 꼴)은 넓어 대표 도시가 멀 수 있으므로, 시·군을 알면 그곳 숙소로 보낸다.
  const main = getRegion(regionSlug).city;
  const city = main.includes("-") && /^[A-Z][a-z]+-(si|gun)$/.test(district) ? district : main;
  const stay = offer("stay", "agoda", "Compare hotels in " + city.split("-")[0], "https://www.agoda.com/city/" + city.toLowerCase() + "-kr.html");
  // 행사는 날짜에 맞춰 이동하고 묵는 일이 먼저다. KTX가 닿지 않는 제주는 투어를 보여 준다.
  return [isEvent && regionSlug !== "jeju" && regionSlug !== "seoul" ? train : tours, stay];
}
