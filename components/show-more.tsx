"use client";

import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { loadPageValue, pageKeyOf, savePageValue } from "@/components/persist";
import type { Locale } from "@/lib/en-labels";

// 펼친 개수는 페이지별로 브라우저에 기억해, 뒤로 오거나 탭을 다시 열어도 유지한다.
// 한 페이지에 목록이 여러 개면 listId로 구분해, 한 목록을 펼쳐도 다른 목록이 따라 펼쳐지지 않게 한다.
function pageKey(listId: string) {
  return pageKeyOf(window.location.pathname, window.location.search) + ":" + listId;
}

export function ShowMore({ children, step = 12, listId = "list", locale = "ko" }: { children: ReactNode; step?: number; listId?: string; locale?: Locale }) {
  const items = Children.toArray(children);
  const [visible, setVisible] = useState(step);

  useEffect(() => {
    const saved = loadPageValue("show-more", pageKey(listId));
    if (saved && saved > step) setVisible(saved);
  }, [listId, step]);

  // 새로 펼친 첫 항목으로 초점을 옮긴다. 버튼에 머물면 키보드·화면 읽기 사용자는 무엇이 늘었는지 모른 채 목록 끝으로 넘어간다.
  const listRef = useRef<HTMLDivElement>(null);
  const [revealFrom, setRevealFrom] = useState<number | null>(null);

  useEffect(() => {
    if (revealFrom === null) return;
    listRef.current?.children[revealFrom]?.querySelector<HTMLElement>("a, button")?.focus();
    setRevealFrom(null);
  }, [revealFrom]);

  function showMore() {
    const next = visible + step;
    setVisible(next);
    setRevealFrom(visible);
    savePageValue("show-more", pageKey(listId), next);
  }

  // 숨긴 항목도 HTML에는 모두 남겨, 크롤러가 전체 장소 링크를 따라갈 수 있게 한다.
  return (
    <>
      <div className="place-list" ref={listRef}>
        {items.map((item, index) => (
          <div key={isValidElement(item) && item.key != null ? item.key : index} className="show-more-item" style={{ display: index < visible ? "contents" : "none" }}>{item}</div>
        ))}
      </div>
      {visible < items.length ? (
        <div className="show-more">
          <button type="button" onClick={showMore}>
            {locale === "en" ? "Show " + Math.min(step, items.length - visible) + " more" : Math.min(step, items.length - visible) + "개 더 보기"} <span aria-hidden="true">↓</span>
          </button>
        </div>
      ) : null}
      {/* 자바스크립트가 꺼져 더보기 버튼이 동작하지 않으면 전부 펼쳐 보여 준다. */}
      <noscript><style>{".show-more-item{display:contents!important}.show-more{display:none}"}</style></noscript>
    </>
  );
}
