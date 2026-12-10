"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { type Visit, clearVisits, loadVisits, topRegion } from "@/components/visit-history";

const SHOWN = 4;

// 이 기기에서 본 장소로 홈 위쪽에 이어 보기 구역을 만든다.
// 서버 HTML은 모두에게 같아야 하므로 처음에는 아무것도 그리지 않고, 화면이 뜬 뒤 기록이 있을 때만 나타난다.
export function RecentVisits() {
  const [visits, setVisits] = useState<Visit[]>([]);

  useEffect(() => {
    setVisits(loadVisits());
  }, []);

  if (!visits.length) return null;
  const region = topRegion(visits);

  function clear() {
    clearVisits();
    setVisits([]);
  }

  return (
    <section className="content-section recent-visits rail" aria-labelledby="recent-visits-title">
      <div className="section-heading">
        <div>
          <h2 id="recent-visits-title">최근 본 여행지</h2>
          <p>이 기기에서 열어 본 곳이에요. 다른 곳으로 보내지 않아요.</p>
        </div>
        <button type="button" className="text-link recent-visits-clear" onClick={clear}>기록 지우기</button>
      </div>
      <div className="place-list">
        {visits.slice(0, SHOWN).map((visit) => (
          <article className="place-card" key={visit.id}>
            <Link className="place-card-link" href={"/places/" + visit.id}>
              <span className="place-card-photo">
                {visit.imageUrl ? (
                  <Image src={visit.imageUrl} alt="" fill sizes="(max-width: 680px) 100vw, 360px" unoptimized />
                ) : (
                  <Icon name="compass" size={34} />
                )}
              </span>
              <span className="place-card-copy">
                {visit.themeName ? <span className="place-card-theme">{visit.themeName}</span> : null}
                <strong>{visit.title}</strong>
                <span className="place-meta">
                  {visit.regionName ? <span>{visit.regionName}</span> : null}
                  {visit.period ? <span>{visit.period}</span> : null}
                </span>
              </span>
            </Link>
          </article>
        ))}
      </div>
      {region ? (
        <p className="recent-visits-region">
          {region.name} 여행지를 {region.count}곳 봤어요.{" "}
          <Link className="text-link" href={"/regions/" + region.slug}>
            {region.name} 여행지 모두 보기<Icon name="arrow" size={17} />
          </Link>
        </p>
      ) : null}
    </section>
  );
}
