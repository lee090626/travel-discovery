"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { loadPageValue, pageKeyOf, savePageValue } from "@/components/persist";

// 처음 연 페이지가 새로고침, 탭 다시 열기, 브라우저 복구로 열렸을 때만 읽던 위치로 돌려놓는다.
// 링크를 눌러 새로 들어온 페이지는 맨 위에서 시작하고, 사이트 안 뒤로 가기는 Next가 스크롤을 맡는다.
let restoredFirstPage = false;

function isResumedLoad() {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === "reload" || entry?.type === "back_forward";
}

export function ScrollKeeper() {
  const pathname = usePathname();

  useEffect(() => {
    const page = pageKeyOf(pathname, window.location.search);

    if (!restoredFirstPage) {
      restoredFirstPage = true;
      const y = isResumedLoad() ? loadPageValue("scroll", page) : undefined;
      // 펼친 목록(ShowMore)이 다시 그려져 페이지가 길어질 때까지 몇 프레임 동안 다시 시도한다.
      if (y) {
        let frames = 0;
        const tryScroll = () => {
          window.scrollTo(0, y);
          if (Math.abs(window.scrollY - y) > 1 && ++frames < 30) requestAnimationFrame(tryScroll);
        };
        requestAnimationFrame(tryScroll);
      }
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const store = () => savePageValue("scroll", page, Math.round(window.scrollY));
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(store, 200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", store);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", store);
    };
  }, [pathname]);

  return null;
}
