import type { IconName } from "@/components/icons";

export type SearchPlace = { id: string; title: string; theme: string; region?: string; period?: string; photo?: string; text?: string };
export type SearchIndex = { themes: Record<string, { name: string; icon: IconName }>; places: SearchPlace[] };

let loaded: SearchIndex | undefined;
let pending: Promise<SearchIndex> | undefined;

// 이미 받아 둔 색인. 뒤로 돌아왔을 때 결과를 첫 화면에 바로 그려 스크롤 위치가 유지되게 한다.
export function loadedSearchIndex() {
  return loaded;
}

export function fetchSearchIndex() {
  pending ??= fetch("/search-index.json")
    .then(async (response) => {
      if (!response.ok) throw new Error("search index " + response.status);
      loaded = (await response.json()) as SearchIndex;
      return loaded;
    })
    .catch((error) => {
      // 실패를 기억하지 않아야 다시 시도할 수 있다.
      pending = undefined;
      throw error;
    });
  return pending;
}

export function searchPlaces(places: SearchPlace[], query: string) {
  const needle = query.toLocaleLowerCase("ko-KR");
  return places.filter((place) => [place.title, place.region, place.text].join(" ").toLocaleLowerCase("ko-KR").includes(needle));
}
