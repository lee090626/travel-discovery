"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { IntentLink as Link } from "@/components/intent-link";
import { type Visit, clearVisits, loadVisits, restoreVisits, topRegion } from "@/components/visit-history";

const SHOWN = 4;

// 이 기기에서 본 장소로 홈 위쪽에 이어 보기 구역을 만든다.
// 서버 HTML은 모두에게 같아야 하므로 처음에는 아무것도 그리지 않고, 화면이 뜬 뒤 기록이 있을 때만 나타난다.
export function RecentVisits() {
  const [visits, setVisits] = useState<Visit[]>([]);

  useEffect(() => {
    setVisits(loadVisits());
  }, []);

  // 한 번 눌러 바로 지우므로, 무엇이 지워졌는지 알리고 되돌릴 수 있게 방금 지운 목록을 들고 있는다.
  const [cleared, setCleared] = useState<Visit[]>([]);
  const [message, setMessage] = useState("");
  // 누른 버튼이 화면에서 사라지면 초점이 페이지 맨 위로 튀므로, 대신 이어서 누를 버튼으로 옮긴다.
  const [focusTarget, setFocusTarget] = useState<"undo" | "clear" | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!focusTarget) return;
    (focusTarget === "undo" ? undoRef : clearRef).current?.focus();
    setFocusTarget(null);
  }, [focusTarget]);

  function clear() {
    clearVisits();
    setCleared(visits);
    setVisits([]);
    setMessage("최근 본 여행지 기록 " + visits.length + "곳을 지웠어요.");
    setFocusTarget("undo");
  }

  function undo() {
    setVisits(restoreVisits(cleared));
    setCleared([]);
    setMessage("기록을 되돌렸어요.");
    setFocusTarget("clear");
  }

  const region = topRegion(visits);

  // 알림 문장은 늘 그려 두어야 바뀔 때 화면 읽기 프로그램이 읽는다. 비어 있으면 자리를 차지하지 않는다.
  return (
    <>
      <div className={"recent-visits-notice" + (message ? " is-shown" : "")}>
        <p role="status">{message}</p>
        {cleared.length ? <button type="button" ref={undoRef} className="text-link recent-visits-clear" onClick={undo}>되돌리기</button> : null}
      </div>
      {visits.length ? (
    <section className="content-section recent-visits rail" aria-labelledby="recent-visits-title">
      <div className="section-heading">
        <div>
          <h2 id="recent-visits-title">최근 본 여행지</h2>
          <p>이 기기에서 열어 본 곳이에요. 다른 곳으로 보내지 않아요.</p>
        </div>
        <button type="button" ref={clearRef} className="text-link recent-visits-clear" onClick={clear}>이 목록 지우기</button>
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
      ) : null}
    </>
  );
}
