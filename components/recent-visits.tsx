"use client";

import { Link } from "@astryxdesign/core/Link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { clearVisits, loadVisits, recordVisit, restoreVisits, topRegion, type Visit } from "@/components/visit-history";

/** 상세 페이지를 연 사실만 이 기기에 남긴다. 화면에는 아무것도 그리지 않는다. */
export function VisitRecorder({ visit }: { visit: Omit<Visit, "at"> }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: visit은 그릴 때마다 새 객체라, 장소가 바뀔 때만 남긴다.
  useEffect(() => recordVisit(visit), [visit.id]);
  return null;
}

/** 이 기기에서 본 장소로 만드는 홈의 이어 보기 줄. 서버 HTML은 모두에게 같아야 하므로 화면이 뜬 뒤에 나타난다. */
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
        <section className="recent-visits" aria-labelledby="recent-visits-title">
          <div>
            <h2 id="recent-visits-title">최근 본 여행지</h2>
            <span>이 기기에만 저장돼요.</span>
            <button type="button" ref={clearRef} className="text-link" onClick={clear}>이 목록 지우기</button>
          </div>
          <div className="theme-pills">
            {visits.slice(0, 4).map(({ id, title }) => <Link key={id} className="theme-pill" href={"/places/" + id}>{title}</Link>)}
            {region ? <Link className="theme-pill" href={"/regions/" + region.slug}>{region.name} 여행지 모두 보기</Link> : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
