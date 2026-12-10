// 브라우저에 남겨 두는 사용자 상태(검색 초안, 펼친 목록, 스크롤). 탭을 닫거나 브라우저가 죽어도 같은 기기에서는 이어진다.
// 서버가 없는 정적 사이트라 다른 기기로는 이어지지 않는다.
// 저장소를 못 쓰는 환경(사파리 사생활 보호 모드, 저장소 가득 참)에서는 조용히 아무것도 하지 않는다.

const PREFIX = "polpol:";
// 페이지별 값은 한 키에 모으고, 가장 오래 안 쓴 페이지부터 지워 저장소가 끝없이 커지지 않게 한다.
export const PAGE_LIMIT = 100;

export function load<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

export function save(key: string, value: unknown) {
  try {
    if (value === undefined) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {}
}

export function withPageValue(map: Record<string, number>, page: string, value: number, limit = PAGE_LIMIT) {
  const next = { ...map };
  delete next[page];
  next[page] = value;
  const keys = Object.keys(next);
  for (const key of keys.slice(0, Math.max(0, keys.length - limit))) delete next[key];
  return next;
}

export function loadPageValue(bucket: string, page: string): number | undefined {
  const value = load<Record<string, number>>(bucket)?.[page];
  return typeof value === "number" ? value : undefined;
}

export function savePageValue(bucket: string, page: string, value: number) {
  save(bucket, withPageValue(load<Record<string, number>>(bucket) ?? {}, page, value));
}

// 페이지별 값의 키. 검색어(q)는 빼서, 공용 기기에서 남이 검색한 단어가 저장소에 쌓이지 않게 한다.
export function pageKeyOf(pathname: string, search: string) {
  const params = new URLSearchParams(search);
  params.delete("q");
  const rest = params.toString();
  return pathname + (rest ? "?" + rest : "");
}

// 검색 초안은 어떤 검색어 화면에서 쓰던 것인지(from), 언제 썼는지(savedAt)와 함께 저장한다.
// 같은 화면으로 돌아왔을 때만 되살려, 다른 검색 결과 화면에 엉뚱한 초안이 끼어들지 않게 한다.
// 공용 기기에서 다음 사람에게 보이지 않도록 하루가 지난 초안은 버린다.
export type SearchDraft = { from: string; text: string; savedAt: number };
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export function draftToRestore(draft: SearchDraft | undefined, initialValue: string, now = Date.now()) {
  if (!draft || typeof draft.text !== "string" || typeof draft.savedAt !== "number") return undefined;
  if (now - draft.savedAt > DRAFT_TTL_MS) return undefined;
  if (draft.from !== initialValue || draft.text === initialValue) return undefined;
  return draft.text.slice(0, 80);
}
