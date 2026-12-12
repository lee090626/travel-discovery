"use client";

import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { SearchForm } from "@/components/astryx-search-form";
import { ShowMore } from "@/components/show-more";
import { ShareButton } from "@/components/share-button";

const SUGGESTIONS = ["부산", "바다", "한옥마을"];

export type SearchEntry = { id: string; haystack: string; card: ReactNode };

export function SearchResults({ entries }: { entries: SearchEntry[] }) {
  const raw = useSearchParams().get("q") || "";
  const query = raw.trim().slice(0, 80);
  const needle = query.toLocaleLowerCase("ko-KR");
  const matches = query ? entries.filter((entry) => entry.haystack.includes(needle)) : [];

  return (
    <>
      <SearchForm key={query} initialValue={query} />
      {query ? (
        <section className="content-section search-results">
          <div className="section-heading">
            <Heading level={2}>{matches.length ? matches.length + "곳을 찾았어요" : "검색 결과"}</Heading>
          </div>
          {matches.length ? <ShareButton title={"‘" + query + "’ 검색 결과"} /> : null}
          {matches.length ? (
            <ShowMore>{matches.map((entry) => <div key={entry.id} style={{ display: "contents" }}>{entry.card}</div>)}</ShowMore>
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
