"use client";

import { Children, isValidElement, type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/icons";
import { loadPageValue, pageKeyOf, savePageValue } from "@/components/persist";
import type { Offer } from "@/lib/affiliate";
import type { Locale } from "@/lib/format";

const SHARE_STATUS = { idle: "", copied: "링크를 복사했어요. 원하는 곳에 붙여 넣으세요.", failed: "링크를 복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요." };

/** 모바일은 OS 공유 시트(카카오톡 포함)를 열고, 지원하지 않거나 실패하면 링크를 복사한다. */
export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [result, setResult] = useState<keyof typeof SHARE_STATUS>("idle");
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(setResult, 4000, "idle");
    return () => clearTimeout(timer);
  }, [result]);

  async function share() {
    setResult("idle");
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, text, url });
    } catch (error) {
      // 사용자가 공유 창을 닫은 경우만 멈춘다. 그 밖의 실패는 복사로 이어 간다.
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <div className="share">
      <button type="button" className="share-button" onClick={share}>{result === "copied" ? "복사했어요" : "친구에게 공유하기"}</button>
      <p className="share-status" role="status">{SHARE_STATUS[result]}</p>
      {/* 인앱 브라우저처럼 주소창이 없는 곳에서도 직접 복사할 수 있게 주소를 보여 준다. */}
      {result === "failed" ? <p className="share-url">{window.location.href}</p> : null}
    </div>
  );
}

const STEP = 12;

/** 펼친 개수는 페이지와 listId별로 브라우저에 기억해, 뒤로 오거나 탭을 다시 열어도 유지한다. */
export function ShowMore({ children, listId = "list", locale = "ko" }: { children: ReactNode; listId?: string; locale?: Locale }) {
  const items = Children.toArray(children);
  const [visible, setVisible] = useState(STEP);
  const listRef = useRef<HTMLDivElement>(null);
  const pageKey = () => pageKeyOf(window.location.pathname, window.location.search) + ":" + listId;

  // biome-ignore lint/correctness/useExhaustiveDependencies: 서버 HTML과 첫 화면이 같아야 하므로, 화면이 뜬 뒤 한 번만 되살린다.
  useEffect(() => setVisible(Math.max(STEP, loadPageValue("show-more", pageKey()) ?? 0)), []);

  function showMore() {
    flushSync(() => setVisible(visible + STEP));
    savePageValue("show-more", pageKey(), visible + STEP);
    // 버튼에 머물면 키보드·화면 읽기 사용자는 무엇이 늘었는지 모르므로, 새로 펼친 첫 항목으로 초점을 옮긴다.
    listRef.current?.children[visible]?.querySelector<HTMLElement>("a, button")?.focus();
  }

  const next = Math.min(STEP, items.length - visible);
  // 숨긴 항목도 HTML에는 모두 남겨, 크롤러가 전체 장소 링크를 따라갈 수 있게 한다. 자바스크립트가 꺼져 있으면 전부 펼친다.
  return (
    <>
      <div className="place-list" ref={listRef}>
        {items.map((item, index) => <div key={isValidElement(item) ? item.key : index} className="show-more-item" style={{ display: index < visible ? "contents" : "none" }}>{item}</div>)}
      </div>
      {next > 0 ? <div className="show-more"><button type="button" onClick={showMore}>{locale === "en" ? "Show " + next + " more" : next + "개 더 보기"} <span aria-hidden="true">↓</span></button></div> : null}
      <noscript><style>{".show-more-item{display:contents!important}.show-more{display:none}"}</style></noscript>
    </>
  );
}

/** 클릭은 affiliate-click 이벤트로만 알린다. 분석 도구를 정하면 여기만 바꾼다. 지금은 dataLayer(GTM 등)가 있을 때만 넣는다. */
export function AffiliateOfferLink({ offer: { partner, partnerName, kind, label, href } }: { offer: Offer }) {
  function log() {
    const detail = { partner, kind, page: window.location.pathname };
    window.dispatchEvent(new CustomEvent("affiliate-click", { detail }));
    (window as { dataLayer?: unknown[] }).dataLayer?.push({ event: "affiliate_click", ...detail });
  }
  // 가운데 버튼으로 새 탭을 열면 click 대신 auxclick이 온다.
  return (
    <a href={href} target="_blank" rel="sponsored noopener noreferrer" onClick={log} onAuxClick={(event) => event.button === 1 && log()}>
      {label} <span className="affiliate-partner">on {partnerName}</span>
      <Icon name="arrow" size={17} />
      <span className="visually-hidden">(ad, opens in a new tab)</span>
    </a>
  );
}
