"use client";

import NextLink from "next/link";
import { type ComponentProps, useState } from "react";

// 화면에 보이는 링크를 전부 미리 받으면 페이지마다 요청이 수십 개 늘어 첫 로딩과 크롤러 수집 예산을 잡아먹는다.
// 마우스를 올리거나 누르거나 초점이 갔을 때만 미리 받는다.
export function IntentLink({ onPointerEnter, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const [active, setActive] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={active ? null : false}
      onPointerEnter={(event) => {
        setActive(true);
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        setActive(true);
        onFocus?.(event);
      }}
    />
  );
}
