"use client";

import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useSearchParams } from "next/navigation";
import { type FocusEvent, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { draftToRestore, load, type SearchDraft, save } from "@/components/persist";
import { PlaceCard } from "@/components/place-card";
import { type Suggestion, suggest } from "@/components/suggest";
import { ShareButton, ShowMore } from "@/components/widgets";

const DRAFT_KEY = "search-draft";

/** 한 번 받은 JSON은 이 탭에서 다시 받지 않는다. 실패하면 다음에 다시 받는다. */
function once<T>(url: string) {
  const cache: { value?: T; loading?: Promise<T> } = {};
  const get = () => (cache.loading ??= fetch(url).then(async (response) => {
    if (!response.ok) throw new Error(url + " " + response.status);
    cache.value = (await response.json()) as T;
    return cache.value;
  }).catch((error) => {
    cache.loading = undefined;
    throw error;
  }));
  return { cache, get };
}
const places = once<Suggestion[]>("/suggest.json");

export function SearchForm({ initialValue = "", hero, restoreDraft = true }: { initialValue?: string; hero?: boolean; restoreDraft?: boolean }) {
  const [value, setValue] = useState(initialValue);
  const [emptyTried, setEmptyTried] = useState(false);
  const [list, setList] = useState<Suggestion[]>([]);
  // 사용자가 직접 입력했을 때만 펼친다. 되살린 초안이나 검색 결과 화면의 검색어로는 열지 않는다.
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const found = open ? suggest(list, value) : [];

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // 추천을 못 받아도 검색 버튼은 그대로 쓸 수 있으므로 알리지 않는다.
  const prepare = () => void places.get().then(setList, () => {});

  // Tab으로 검색창을 벗어나면 닫는다. 화면을 누를 때는 옮겨 간 곳이 비어 올 수 있어 위의 pointerdown이 맡는다.
  const leave = ({ relatedTarget }: FocusEvent) => void (relatedTarget && !rootRef.current?.contains(relatedTarget) && setOpen(false));

  /** 위아래 화살표로 입력창과 추천 사이를 오가고, Esc로 닫는다. */
  function moveFocus(event: KeyboardEvent<HTMLElement>) {
    if (!found.length || event.nativeEvent.isComposing) return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("input, .search-suggestions a")];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? at + 1 : event.key === "ArrowUp" ? at - 1 : event.key === "Escape" ? 0 : -1;
    if (event.key === "Escape") setOpen(false);
    if (at < 0 || !stops[next]) return;
    event.preventDefault();
    stops[next].focus();
  }

  // 서버 HTML과 첫 화면이 같아야 하므로, 저장된 초안은 화면이 뜬 뒤에 되살린다.
  useEffect(() => {
    if (restoreDraft) setValue((current) => draftToRestore(load<SearchDraft>(DRAFT_KEY), initialValue) ?? current);
  }, [initialValue, restoreDraft]);

  // 글자마다 바로 저장해, 탭을 닫거나 브라우저가 죽어도 쓰던 문장이 남게 한다.
  function update(input: string) {
    const text = input.slice(0, 80);
    setValue(text);
    setOpen(true);
    // 스크립트보다 먼저 입력창을 누른 경우와 받기에 실패한 경우에도 입력하면 받는다.
    prepare();
    if (text.trim()) setEmptyTried(false);
    save(DRAFT_KEY, text === initialValue ? undefined : { from: initialValue, text, savedAt: Date.now() });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    // 자동 완성처럼 상태를 거치지 않고 채워진 값도 있으니, 실제로 보낼 값을 읽는다.
    if (String(new FormData(event.currentTarget).get("q") ?? "").trim()) return save(DRAFT_KEY, undefined);
    // 빈 칸이면 빈 검색 페이지로 넘기지 않고 그 자리에서 알린다. 다시 눌러도 읽히도록 알림을 비웠다가 채운다.
    event.preventDefault();
    setEmptyTried(false);
    requestAnimationFrame(() => setEmptyTried(true));
    event.currentTarget.querySelector("input")?.focus();
  }

  return (
    <search ref={rootRef} className="search-box" onFocus={prepare} onBlur={leave} onKeyDown={moveFocus}>
      <form className={"search-form" + (hero ? " is-hero" : "")} action="/search" onSubmit={submit}>
        <TextInput containerClassName="search-input" controlClassName="search-control" type="search" label="여행지 검색" isLabelHidden value={value} onChange={update} htmlName="q" placeholder="예: 부산, 바다, 한옥마을" startIcon={<Icon name="search" size={18} />} size="lg" autoComplete="off" enterKeyHint="search" />
        <Button className="search-button" label="검색" type="submit" variant="primary" size="lg" />
      </form>
      {found.length ? (
        <ul className="search-suggestions" aria-label="바로 가기">
          {found.map(([label, note, href]) => <li key={href}><Link href={href} onClick={() => save(DRAFT_KEY, undefined)}><strong>{label}</strong> <span>{note}</span></Link></li>)}
        </ul>
      ) : null}
      {/* 알림 영역은 늘 그려 두어야 문구가 바뀔 때 화면 읽기 프로그램이 읽는다. */}
      <p className={found.length ? "visually-hidden" : "search-notice"} role="status">{found.length ? "바로 갈 수 있는 곳 " + found.length + "개. 아래 화살표로 고를 수 있어요." : emptyTried ? "찾을 곳을 입력해 주세요. 예: 부산, 바다, 한옥마을" : null}</p>
    </search>
  );
}

type SearchPlace = { id: string; title: string; theme: string; region: string; period?: string; photo?: string; text: string };
export type SearchIndex = { themes: Record<string, { name: string; icon: IconName }>; places: SearchPlace[] };

// 뒤로 돌아왔을 때는 받아 둔 색인으로 결과를 첫 화면에 바로 그려 스크롤 위치가 유지되게 한다.
const searchIndex = once<SearchIndex>("/search-index.json");

function Matches({ index: { themes, places }, query }: { index: SearchIndex; query: string }) {
  const needle = query.toLocaleLowerCase("ko-KR");
  const matches = places.filter(({ title, region, text }) => [title, region, text].join(" ").toLocaleLowerCase("ko-KR").includes(needle));
  return (
    <>
      <div className="section-heading"><Heading level={2}>{matches.length ? matches.length + "곳을 찾았어요" : "검색 결과"}</Heading></div>
      {matches.length ? (
        <>
          <ShareButton title={"‘" + query + "’ 검색 결과"} />
          <ShowMore>
            {matches.map(({ id, title, theme, region, period, photo }) => <PlaceCard key={id} href={"/places/" + id} title={title} themeName={themes[theme].name} icon={themes[theme].icon} imageUrl={photo} meta={[region, period]} />)}
          </ShowMore>
        </>
      ) : (
        <div className="empty-state">
          <img className="empty-mascot" src="/images/mascot-empty.webp" alt="갸우뚱하는 뽈뽈이" width={140} height={140} />
          <strong>앗, 뽈뽈이도 못 찾았어요.</strong>
          <Text as="p">이런 검색어는 어때요?</Text>
          <div className="theme-pills">
            {["부산", "바다", "한옥마을"].map((word) => <Link key={word} className="theme-pill" href={"/search?q=" + encodeURIComponent(word)}>{word}</Link>)}
          </div>
        </div>
      )}
    </>
  );
}

export function SearchResults() {
  const query = (useSearchParams().get("q") || "").trim().slice(0, 80);
  const [index, setIndex] = useState(searchIndex.cache.value);
  const [failed, setFailed] = useState(false);

  function loadIndex() {
    setFailed(false);
    searchIndex.get().then(setIndex, () => setFailed(true));
  }
  // 검색어가 없어도 미리 받아 두면 입력하자마자 결과를 보여 줄 수 있다.
  useEffect(loadIndex, []);

  return (
    <>
      <SearchForm key={query} initialValue={query} />
      {query ? (
        <section className="content-section search-results">
          {index ? <Matches index={index} query={query} /> : (
            <div className="empty-state" role="status">
              <Text as="p">{failed ? "검색 정보를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요." : "여행지를 찾고 있어요…"}</Text>
              {failed ? <button type="button" className="theme-pill" onClick={loadIndex}>다시 시도</button> : null}
            </div>
          )}
        </section>
      ) : null}
    </>
  );
}
