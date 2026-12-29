// 화면 언어와 날짜 표기. 관광 스냅샷(4MB)을 부르지 않아 브라우저 코드에서도 쓸 수 있다.
export type Locale = "ko" | "en";

/** 두 언어 공통 경로("/places/1")를 화면 언어에 맞는 주소로 바꾼다. */
export const localPath = (path: string, locale: Locale) => (locale === "ko" ? path : path === "/" ? "/en" : "/en" + path);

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
