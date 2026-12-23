import type { OfferKind, PartnerId } from "@/lib/affiliate";

export type AffiliateClick = {
  partner: PartnerId;
  kind: OfferKind;
  /** 링크가 놓인 페이지 경로 */
  page: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

// 제휴 클릭을 알리는 유일한 지점. 분석 도구를 정하면 여기만 바꾼다.
// 지금은 아무 데도 전송하지 않고, 페이지에 dataLayer(GTM 등)가 있을 때만 넣는다.
export function logAffiliateClick(click: AffiliateClick) {
  window.dispatchEvent(new CustomEvent("affiliate-click", { detail: click }));
  window.dataLayer?.push({ event: "affiliate_click", ...click });
}
