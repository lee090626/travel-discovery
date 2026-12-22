"use client";

import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SearchForm } from "@/components/astryx-search-form";
import { PlaceCardView } from "@/components/place-card";
import { fetchSearchIndex, loadedSearchIndex, searchPlaces } from "@/components/search-index";
import { ShowMore } from "@/components/show-more";
import { ShareButton } from "@/components/share-button";

const SUGGESTIONS = ["부산", "바다", "한옥마을"];

export function SearchResults() {
  const raw = useSearchParams().get("q") || "";
  const query = raw.trim().slice(0, 80);
  const [index, setIndex] = useState(loadedSearchIndex);
  const [failed, setFailed] = useState(false);
  const matches = query && index ? searchPlaces(index.places, query) : [];

  function loadIndex() {
    setFailed(false);
    fetchSearchIndex().then(setIndex, () => setFailed(true));
  }

  // 검색어가 없어도 미리 받아 두면 입력하자마자 결과를 보여 줄 수 있다.
  useEffect(loadIndex, []);

  return (
    <>
      <SearchForm key={query} initialValue={query} />
      {query && !index ? (
        <section className="content-section search-results">
          <div className="empty-state" role="status">
            <Text as="p">{failed ? "검색 정보를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요." : "여행지를 찾고 있어요…"}</Text>
            {failed ? <button type="button" className="theme-pill" onClick={loadIndex}>다시 시도</button> : null}
          </div>
        </section>
      ) : null}
      {query && index ? (
        <section className="content-section search-results">
          <div className="section-heading">
            <Heading level={2}>{matches.length ? matches.length + "곳을 찾았어요" : "검색 결과"}</Heading>
          </div>
          {matches.length ? <ShareButton title={"‘" + query + "’ 검색 결과"} /> : null}
          {matches.length ? (
            <ShowMore>{matches.map((place) => (
              <PlaceCardView
                key={place.id}
                id={place.id}
                title={place.title}
                themeSlug={place.theme}
                themeName={index.themes[place.theme]?.name}
                icon={index.themes[place.theme]?.icon}
                regionName={place.region}
                period={place.period}
                photoUrl={place.photo}
              />
            ))}</ShowMore>
          ) : (
            <div className="empty-state">
              <img className="empty-mascot" src="/images/mascot-empty.webp" alt="갸우뚱하는 뽈뽈이" width={140} height={140} />
              <strong>앗, 뽈뽈이도 못 찾았어요.</strong>
              <Text as="p">이런 검색어는 어때요?</Text>
              <div className="theme-pills">
                {SUGGESTIONS.map((word) => <Link key={word} className="theme-pill" href={"/search?q=" + encodeURIComponent(word)}>{word}</Link>)}
              </div>
            </div>
          )}
        </section>
      ) : null}
    </>
  );
}
