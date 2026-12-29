"use client";

import { Link } from "@astryxdesign/core/Link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/icons";
import { PlaceCard } from "@/components/place-card";
import { clearVisits, loadVisits, recordVisit, restoreVisits, topRegion, type Visit } from "@/components/visit-history";

/** 상세 페이지를 연 사실만 이 기기에 남긴다. 화면에는 아무것도 그리지 않는다. */
export function VisitRecorder({ visit }: { visit: Omit<Visit, "at"> }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: visit은 그릴 때마다 새 객체라, 장소가 바뀔 때만 남긴다.
  useEffect(() => recordVisit(visit), [visit.id]);
  return null;
}

/** 이 기기에서 본 장소로 만드는 홈의 이어 보기 구역. 서버 HTML은 모두에게 같아야 하므로 화면이 뜬 뒤에 나타난다. */
export function RecentVisits() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [cleared, setCleared] = useState<Visit[]>([]);
  const [message, setMessage] = useState("");
  const undoRef = useRef<HTMLButtonElement>(null);
  const clearRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setVisits(loadVisits()), []);

  function show(next: Visit[], undoable: Visit[], text: string) {
    flushSync(() => {
      setVisits(next);
      setCleared(undoable);
      setMessage(text);
    });
    // 누른 버튼이 사라지면 초점이 페이지 맨 위로 튀므로, 이어서 누를 버튼으로 옮긴다.
    (undoRef.current ?? clearRef.current)?.focus();
  }

  function clear() {
    clearVisits();
    show([], visits, "최근 본 여행지 기록 " + visits.length + "곳을 지웠어요.");
  }

  const region = topRegion(visits);
  // 알림 문장은 늘 그려 두어야 바뀔 때 화면 읽기 프로그램이 읽는다.
  return (
    <>
      <div className={"recent-visits-notice" + (message ? " is-shown" : "")}>
        <p role="status">{message}</p>
        {cleared.length ? <button type="button" ref={undoRef} className="text-link" onClick={() => show(restoreVisits(cleared), [], "기록을 되돌렸어요.")}>되돌리기</button> : null}
      </div>
      {visits.length ? (
        <section className="content-section rail" aria-labelledby="recent-visits-title">
          <div className="section-heading">
            <div>
              <h2 id="recent-visits-title">최근 본 여행지</h2>
              <p>이 기기에서 열어 본 곳이에요. 다른 곳으로 보내지 않아요.</p>
            </div>
            <button type="button" ref={clearRef} className="text-link" onClick={clear}>이 목록 지우기</button>
          </div>
          <div className="place-list">
            {visits.slice(0, 4).map(({ id, title, themeName, imageUrl, regionName, period }) => <PlaceCard key={id} title={title} themeName={themeName} imageUrl={imageUrl} href={"/places/" + id} meta={[regionName, period]} />)}
          </div>
          {region ? (
            <p className="recent-visits-region">
              {region.name} 여행지를 {region.count}곳 봤어요. <Link className="text-link" href={"/regions/" + region.slug}>{region.name} 여행지 모두 보기<Icon name="arrow" size={17} /></Link>
            </p>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
