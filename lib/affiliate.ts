// 세시간전(3hoursahead) 제휴 링크. 지역 숙소는 여기어때 지역 검색, 투어는 마이리얼트립 상품, 렌터카는 찜카 국내 렌터카 메인.
const DEFAULT_STAY_URL = "https://3ha.in/r/887679";

const STAY_URLS: Record<string, string> = {
  seoul: "https://3ha.in/r/887774",
  incheon: "https://3ha.in/r/887776",
  daejeon: "https://3ha.in/r/887777",
  daegu: "https://3ha.in/r/887778",
  gwangju: "https://3ha.in/r/887780",
  busan: "https://3ha.in/r/887781",
  ulsan: "https://3ha.in/r/887782",
  sejong: "https://3ha.in/r/887783",
  gyeonggi: "https://3ha.in/r/887784",
  gangwon: "https://3ha.in/r/887785",
  chungbuk: "https://3ha.in/r/887787",
  chungnam: "https://3ha.in/r/887789",
  gyeongbuk: "https://3ha.in/r/887790",
  gyeongnam: "https://3ha.in/r/887792",
  jeonbuk: "https://3ha.in/r/887793",
  jeonnam: "https://3ha.in/r/887794",
  jeju: "https://3ha.in/r/887795",
};

const TOURS: Record<string, { title: string; url: string }> = {
  seoul: { title: "서울 시내 역사 투어", url: "https://3ha.in/r/887797" },
  incheon: { title: "월미도 썬셋 불꽃 크루즈", url: "https://3ha.in/r/887961" },
  daegu: { title: "대구 이월드 자유이용권", url: "https://3ha.in/r/887952" },
  gwangju: { title: "5·18 사적지 인문 투어", url: "https://3ha.in/r/887953" },
  busan: { title: "부산투어패스", url: "https://3ha.in/r/887954" },
  ulsan: { title: "울산 요트 투어", url: "https://3ha.in/r/887955" },
  sejong: { title: "세종 공룡월드 이용권", url: "https://3ha.in/r/887956" },
  chungbuk: { title: "단양투어패스", url: "https://3ha.in/r/887957" },
  jeonnam: { title: "여수투어패스", url: "https://3ha.in/r/887958" },
  daejeon: { title: "대전 먹캉스 투어", url: "https://3ha.in/r/887800" },
  gyeonggi: { title: "경기투어패스 통합이용권", url: "https://3ha.in/r/887806" },
  gangwon: { title: "강릉 여행 투어", url: "https://3ha.in/r/887807" },
  chungnam: { title: "충남투어패스 통합권", url: "https://3ha.in/r/887809" },
  gyeongbuk: { title: "경북투어패스 신라", url: "https://3ha.in/r/887810" },
  gyeongnam: { title: "창원투어패스", url: "https://3ha.in/r/887812" },
  jeonbuk: { title: "전북투어패스 프리미엄권", url: "https://3ha.in/r/887813" },
  jeju: { title: "제주 프라이빗 자유 투어", url: "https://3ha.in/r/887815" },
};

export function stayUrl(regionSlug?: string) {
  return (regionSlug && STAY_URLS[regionSlug]) || process.env.AFFILIATE_URL?.trim() || DEFAULT_STAY_URL;
}

export function tourOffer(regionSlug?: string) {
  return regionSlug ? TOURS[regionSlug] : undefined;
}

export const RENTAL_URL = "https://3ha.in/r/887942";

// ── 영문판(/en) 제휴 ──────────────────────────────────────────────
// 제휴 ID가 나오기 전까지는 추적값 없는 일반 주소로 연결된다. 승인되면 코드 수정 없이 빌드 환경변수만 넣는다.
//   AFFILIATE_AGODA / AFFILIATE_TRIPCOM / AFFILIATE_KLOOK 값은 둘 중 하나:
//   - 주소 뒤에 붙일 추적값:  cid=1234567
//   - {url}이 든 전환 주소:   https://affiliate.example/redirect?aid=1&k_site={url}
//   EN_TOURS_PARTNER=klook   투어 링크를 Trip.com 대신 Klook으로
//   EN_AFFILIATES=off        영문판 제휴 영역 전체 숨김
export type PartnerId = "agoda" | "tripcom" | "klook";
export type OfferKind = "tours" | "stay" | "transport";
export type Offer = { kind: OfferKind; partner: PartnerId; partnerName: string; label: string; href: string };

const PARTNERS: Record<PartnerId, { name: string; tracking: string | undefined }> = {
  agoda: { name: "Agoda", tracking: process.env.AFFILIATE_AGODA },
  tripcom: { name: "Trip.com", tracking: process.env.AFFILIATE_TRIPCOM },
  klook: { name: "Klook", tracking: process.env.AFFILIATE_KLOOK },
};

export const EN_AFFILIATE_REL = "sponsored noopener noreferrer";

// Agoda 도시 페이지는 광역시는 이름, 시·군은 "gangneung-si"처럼 쓴다. 도 단위 페이지는 대표 도시로 보낸다.
const STAY_CITIES: Record<string, { name: string; slug: string }> = {
  seoul: { name: "Seoul", slug: "seoul" },
  incheon: { name: "Incheon", slug: "incheon" },
  daejeon: { name: "Daejeon", slug: "daejeon" },
  daegu: { name: "Daegu", slug: "daegu" },
  gwangju: { name: "Gwangju", slug: "gwangju" },
  busan: { name: "Busan", slug: "busan" },
  ulsan: { name: "Ulsan", slug: "ulsan" },
  sejong: { name: "Daejeon", slug: "daejeon" }, // 세종은 Agoda 도시 페이지가 없다.
  gyeonggi: { name: "Suwon", slug: "suwon-si" },
  gangwon: { name: "Gangneung", slug: "gangneung-si" },
  chungbuk: { name: "Cheongju", slug: "cheongju-si" },
  chungnam: { name: "Cheonan", slug: "cheonan-si" },
  gyeongbuk: { name: "Gyeongju", slug: "gyeongju-si" },
  gyeongnam: { name: "Changwon", slug: "changwon-si" },
  jeonbuk: { name: "Jeonju", slug: "jeonju-si" },
  jeonnam: { name: "Yeosu", slug: "yeosu-si" },
  jeju: { name: "Jeju", slug: "jeju" },
};
const METRO_REGIONS = new Set(["seoul", "incheon", "daejeon", "daegu", "gwangju", "busan", "ulsan", "sejong", "jeju"]);

export function trackedUrl(destination: string, tracking: string | undefined) {
  const value = tracking?.trim();
  if (!value) return destination;
  try {
    if (value.includes("{url}")) {
      const url = new URL(value.replaceAll("{url}", encodeURIComponent(destination)));
      return url.protocol === "https:" ? url.toString() : destination;
    }
    const url = new URL(destination);
    for (const [key, item] of new URLSearchParams(value)) url.searchParams.set(key, item);
    return url.toString();
  } catch {
    return destination;
  }
}

function offer(kind: OfferKind, partner: PartnerId, label: string, destination: string): Offer {
  return { kind, partner, partnerName: PARTNERS[partner].name, label, href: trackedUrl(destination, PARTNERS[partner].tracking) };
}

function toursOffer(place: string) {
  // Klook 검색 주소는 봇 차단 때문에 자동으로 확인하지 못했다. 켜기 전에 브라우저로 한 번 열어 볼 것.
  return process.env.EN_TOURS_PARTNER === "klook"
    ? offer("tours", "klook", "Tours & tickets in " + place, "https://www.klook.com/en-US/search/result/?query=" + encodeURIComponent(place))
    : offer("tours", "tripcom", "Tours & tickets in " + place, "https://www.trip.com/things-to-do/list?keyword=" + encodeURIComponent(place));
}

function stayOffer(regionSlug: string, district?: string) {
  // 도 지역은 넓어 대표 도시가 멀 수 있으므로, 시·군을 알면 그곳 숙소로 보낸다.
  const local = !METRO_REGIONS.has(regionSlug) && district?.match(/^([A-Z][a-z]+)-(si|gun)$/);
  const city = local ? { name: local[1], slug: local[0].toLowerCase() } : STAY_CITIES[regionSlug];
  return city && offer("stay", "agoda", "Compare hotels in " + city.name, "https://www.agoda.com/city/" + city.slug + "-kr.html");
}

function transportOffer() {
  return offer("transport", "tripcom", "KTX train tickets", "https://www.trip.com/trains/korail/");
}

/** 페이지 성격에 맞는 제휴 링크. 한 페이지에 최대 두 개다. */
export function englishOffers({ regionSlug, regionName, district, isEvent }: { regionSlug?: string; regionName?: string; district?: string; isEvent?: boolean }): Offer[] {
  if (process.env.EN_AFFILIATES === "off") return [];
  if (!regionSlug || !regionName) return [transportOffer()];
  const stay = stayOffer(regionSlug, district);
  // 행사는 날짜에 맞춰 이동하고 묵는 일이 먼저다. KTX가 닿지 않는 제주는 투어를 보여 준다.
  const other = isEvent && regionSlug !== "jeju" && regionSlug !== "seoul" ? transportOffer() : toursOffer(regionName);
  return stay ? [other, stay] : [other];
}
