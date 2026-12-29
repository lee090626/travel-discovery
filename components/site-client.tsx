"use client";

import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { LinkProvider } from "@astryxdesign/core/Link";
import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentProps, type ReactNode, type SyntheticEvent, useEffect, useState } from "react";
import { loadPageValue, pageKeyOf, savePageValue } from "@/components/persist";
import type { Locale } from "@/lib/format";

/**
 * 화면에 보이는 링크를 전부 미리 받으면 요청이 수십 개 늘어, 마우스를 올리거나 누르거나 초점이 갔을 때만 미리 받는다.
 * 장소 페이지는 미리 받기용 조각 파일을 배포하지 않으므로(scripts/prune-export.mjs) 누를 때 받는다.
 */
function IntentLink({ onPointerEnter, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const [active, setActive] = useState(false);
  const activate = <E,>(handler?: (event: E) => void) => (event: E) => {
    setActive(true);
    handler?.(event);
  };
  const canPrefetch = active && !/^(\/en)?\/places\//.test(String(props.href));
  return <NextLink {...props} prefetch={canPrefetch ? null : false} onPointerEnter={activate(onPointerEnter)} onFocus={activate(onFocus)} />;
}

/** Astryx가 화면 읽기 프로그램에 들려주는 문구("새 탭에서 열림" 등)도 화면 언어에 맞춘다. 영어는 Astryx 기본값이다. */
export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <InternationalizationProvider locale={locale === "en" ? "en" : "ko-KR"} messages={{ "ko-KR": koKR }}>
      <Theme theme={neutralTheme} mode="light"><LinkProvider component={IntentLink}>{children}</LinkProvider></Theme>
    </InternationalizationProvider>
  );
}

/** 지금 페이지의 짝은 head의 hreflang에 이미 있으므로, 누르기 직전에 읽어 그 페이지로 보낸다. 짝이 없으면 상대 언어의 홈으로 간다. */
export function LanguageSwitch({ to }: { to: Locale }) {
  const home = to === "en" ? "/en" : "/";
  function point(event: SyntheticEvent<HTMLAnchorElement>) {
    const pair = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="' + to + '"]');
    event.currentTarget.href = pair ? new URL(pair.href).pathname : home;
  }
  // 두 언어는 루트 레이아웃이 달라 어차피 새로 읽으므로 일반 링크를 쓴다.
  return <a className="language-switch" href={home} hrefLang={to} lang={to} onPointerDown={point} onFocus={point} onClick={point}>{to === "en" ? "English" : "한국어"}</a>;
}

let firstPage = true;

/** 새로고침, 탭 다시 열기, 브라우저 복구로 연 첫 페이지만 읽던 위치로 돌려놓는다. 사이트 안 이동은 Next가 스크롤을 맡는다. */
export function ScrollKeeper() {
  const pathname = usePathname();
  useEffect(() => {
    const page = pageKeyOf(pathname, window.location.search);
    const leaving = new AbortController();
    const listen = (type: string, handler: () => void) => window.addEventListener(type, handler, { passive: true, signal: leaving.signal });

    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    let target = firstPage && ["reload", "back_forward"].includes(entry?.type) ? loadPageValue("scroll", page) : undefined;
    firstPage = false;
    const stop = () => {
      target = undefined;
    };
    // 펼친 목록이나 검색 결과가 그려져 페이지가 길어질 때까지 다시 시도하되, 사용자가 직접 움직이면 멈춘다.
    const deadline = performance.now() + 5000;
    const restore = () => {
      if (!target) return;
      window.scrollTo(0, target);
      if (Math.abs(window.scrollY - target) > 1 && performance.now() < deadline) requestAnimationFrame(restore);
    };
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) listen(type, stop);
    requestAnimationFrame(restore);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const store = () => savePageValue("scroll", page, Math.round(window.scrollY));
    listen("scroll", () => {
      clearTimeout(timer);
      timer = setTimeout(store, 200);
    });
    listen("pagehide", store);
    return () => {
      stop();
      clearTimeout(timer);
      leaving.abort();
    };
  }, [pathname]);
  return null;
}
