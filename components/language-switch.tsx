"use client";

import type { SyntheticEvent } from "react";

// 지금 페이지의 짝은 head의 hreflang에 이미 있으므로, 누르기 직전에 읽어 그 페이지로 보낸다.
// 장소별 짝 목록을 스크립트에 싣지 않아도 되고, 짝이 없으면 상대 언어의 홈으로 간다.
export function LanguageSwitch({ to }: { to: "ko" | "en" }) {
  function point(event: SyntheticEvent<HTMLAnchorElement>) {
    const pair = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="' + to + '"]');
    event.currentTarget.href = pair ? new URL(pair.href).pathname : to === "en" ? "/en" : "/";
  }
  // 두 언어는 루트 레이아웃이 달라 어차피 새로 읽으므로 일반 링크를 쓴다.
  return (
    <a className="language-switch" href={to === "en" ? "/en" : "/"} hrefLang={to} lang={to} onPointerDown={point} onFocus={point} onClick={point}>
      {to === "en" ? "English" : "한국어"}
    </a>
  );
}
