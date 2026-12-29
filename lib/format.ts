// 화면 언어와 날짜 표기. 관광 스냅샷(4MB)을 부르지 않아 브라우저 코드에서도 쓸 수 있다.
export type Locale = "ko" | "en";

/** 두 언어 공통 경로("/places/1")를 화면 언어에 맞는 주소로 바꾼다. */
export const localPath = (path: string, locale: Locale) => (locale === "ko" ? path : path === "/" ? "/en" : "/en" + path);

type Destination = { title: string; address?: string; contentTypeId: string; location?: { lat: number; lng: number } };

/**
 * 도착지를 채워 지도의 길찾기를 여는 링크. 한국어는 카카오맵, 영문은 영어 화면이 있는 구글 지도다(둘 다 키가 필요 없는 공식 링크).
 * 여행 코스는 좌표가 출발점 하나뿐이다. 좌표가 없으면 주소로 찾는다.
 */
export function directions({ title, address, contentTypeId, location }: Destination, locale: Locale) {
  const point = location && location.lat + "," + location.lng;
  if (locale === "en") return { label: "Directions", href: "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" + encodeURIComponent(point ?? address ?? title) };
  if (!point) return { label: "지도에서 찾기", href: "https://map.kakao.com/link/search/" + encodeURIComponent(address ?? title) };
  // 이름 뒤의 쉼표로 좌표를 나누는 주소라, 이름 속 쉼표는 뺀다.
  return { label: contentTypeId === "25" ? "출발점 길찾기" : "길찾기", href: "https://map.kakao.com/link/to/" + encodeURIComponent(title.replace(/[,/]/g, " ")) + "," + point };
}

// 날짜는 TourAPI처럼 YYYYMMDD 문자열로 다룬다. 글자 순서가 곧 날짜 순서다.
type Period = { eventStartDate?: string; eventEndDate?: string };

export const koreaDateKey = (now = Date.now()) => new Date(now + 9 * 3600000).toISOString().slice(0, 10).replace(/-/g, "");
export const formatDate = (key: string, separator = ".") => [key.slice(0, 4), key.slice(4, 6), key.slice(6, 8)].join(separator);
export const addDays = (key: string, days: number) => koreaDateKey(Date.parse(formatDate(key, "-")) + days * 86400000);

/** TourAPI 날짜(YYYYMMDD로 시작)를 한국 시각 자정의 Date로 바꾼다. */
export function parseDate(key = "") {
  const date = new Date(formatDate(key, "-") + "T00:00:00+09:00");
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const eventPeriod = ({ eventStartDate, eventEndDate }: Period) => (eventStartDate && eventEndDate ? formatDate(eventStartDate) + " — " + formatDate(eventEndDate) : "");

export function dateEn(key: string, withYear = true) {
  return new Date(formatDate(key, "-")).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: withYear ? "numeric" : undefined });
}

export function periodEn({ eventStartDate: start, eventEndDate: end }: Period) {
  if (!start || !end) return "";
  return (start === end ? "" : dateEn(start, start.slice(0, 4) !== end.slice(0, 4)) + " – ") + dateEn(end);
}
