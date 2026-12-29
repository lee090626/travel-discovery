"use client";

import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { draftToRestore, load, type SearchDraft, save } from "@/components/persist";
import { PlaceCard } from "@/components/place-card";
import { ShareButton, ShowMore } from "@/components/widgets";

const DRAFT_KEY = "search-draft";

export function SearchForm({ initialValue = "", hero, restoreDraft = true }: { initialValue?: string; hero?: boolean; restoreDraft?: boolean }) {
  const [value, setValue] = useState(initialValue);
  const [emptyTried, setEmptyTried] = useState(false);

  // 서버 HTML과 첫 화면이 같아야 하므로, 저장된 초안은 화면이 뜬 뒤에 되살린다.
  useEffect(() => {
    if (restoreDraft) setValue((current) => draftToRestore(load<SearchDraft>(DRAFT_KEY), initialValue) ?? current);
  }, [initialValue, restoreDraft]);

  // 글자마다 바로 저장해, 탭을 닫거나 브라우저가 죽어도 쓰던 문장이 남게 한다.
  function update(input: string) {
    const text = input.slice(0, 80);
    setValue(text);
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
    <search>
      <form className={"search-form" + (hero ? " is-hero" : "")} action="/search" onSubmit={submit}>
        <TextInput containerClassName="search-input" controlClassName="search-control" type="search" label="여행지 검색" isLabelHidden value={value} onChange={update} htmlName="q" placeholder="예: 부산, 바다, 한옥마을" startIcon={<Icon name="search" size={18} />} size="lg" autoComplete="off" enterKeyHint="search" />
        <Button className="search-button" label="검색" type="submit" variant="primary" size="lg" />
      </form>
      {/* 알림 영역은 늘 그려 두어야 문구가 바뀔 때 화면 읽기 프로그램이 읽는다. */}
      <p className="search-notice" role="status">{emptyTried ? "찾을 곳을 입력해 주세요. 예: 부산, 바다, 한옥마을" : null}</p>
    </search>
  );
}

type SearchPlace = { id: string; title: string; theme: string; region: string; period?: string; photo?: string; text: string };
export type SearchIndex = { themes: Record<string, { name: string; icon: IconName }>; places: SearchPlace[] };

// 받아 둔 색인. 뒤로 돌아왔을 때 결과를 첫 화면에 바로 그려 스크롤 위치가 유지되게 한다.
let loaded: SearchIndex | undefined;

async function fetchIndex() {
  if (loaded) return loaded;
  const response = await fetch("/search-index.json");
  if (!response.ok) throw new Error("search index " + response.status);
  loaded = (await response.json()) as SearchIndex;
  return loaded;
}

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
  const [index, setIndex] = useState(loaded);
  const [failed, setFailed] = useState(false);

  function loadIndex() {
    setFailed(false);
    fetchIndex().then(setIndex, () => setFailed(true));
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
