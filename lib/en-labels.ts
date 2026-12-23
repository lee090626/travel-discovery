import type { ThemeSlug } from "@/lib/travel";

export type Locale = "ko" | "en";

export const SITE_NAME_EN = "Bbolbbol";

export const REGION_NAMES_EN: Record<string, string> = {
  seoul: "Seoul", incheon: "Incheon", daejeon: "Daejeon", daegu: "Daegu", gwangju: "Gwangju", busan: "Busan",
  ulsan: "Ulsan", sejong: "Sejong", gyeonggi: "Gyeonggi", gangwon: "Gangwon", chungbuk: "Chungbuk", chungnam: "Chungnam",
  gyeongbuk: "Gyeongbuk", gyeongnam: "Gyeongnam", jeonbuk: "Jeonbuk", jeonnam: "Jeonnam", jeju: "Jeju",
};

export const THEME_NAMES_EN: Record<ThemeSlug, string> = {
  nature: "Nature & Parks",
  culture: "Culture & History",
  outdoor: "Outdoor Activities",
  courses: "Itineraries",
  food: "Food",
  events: "Festivals & Events",
};

// 한국어 경로("/places/1")를 화면 언어에 맞는 주소로 바꾼다.
export function localPath(path: string, locale: Locale = "ko") {
  if (locale === "ko") return path;
  return path === "/" ? "/en" : "/en" + path;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function dateEn(key: string, withYear = true) {
  return MONTHS[Number(key.slice(4, 6)) - 1] + " " + Number(key.slice(6, 8)) + (withYear ? ", " + key.slice(0, 4) : "");
}

export function periodEn(item: { eventStartDate?: string; eventEndDate?: string }) {
  const { eventStartDate: start, eventEndDate: end } = item;
  if (start?.length !== 8 || end?.length !== 8) return "";
  if (start === end) return dateEn(start);
  return dateEn(start, start.slice(0, 4) !== end.slice(0, 4)) + " – " + dateEn(end);
}
