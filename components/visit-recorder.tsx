"use client";

import { useEffect } from "react";
import { type Visit, recordVisit } from "@/components/visit-history";

// 상세 페이지를 연 사실만 이 기기에 남긴다. 화면에는 아무것도 그리지 않는다.
export function VisitRecorder(visit: Omit<Visit, "at">) {
  const { id, title, regionSlug, regionName, themeName, imageUrl, period, eventEnd } = visit;
  useEffect(() => {
    recordVisit({ id, title, regionSlug, regionName, themeName, imageUrl, period, eventEnd });
  }, [id, title, regionSlug, regionName, themeName, imageUrl, period, eventEnd]);
  return null;
}
