"use client";

import { logAffiliateClick } from "@/components/affiliate-events";
import { Icon } from "@/components/icons";
import type { Offer } from "@/lib/affiliate";

export function AffiliateOfferLink({ offer, rel }: { offer: Offer; rel: string }) {
  const log = () => logAffiliateClick({ partner: offer.partner, kind: offer.kind, page: window.location.pathname });
  return (
    <a
      href={offer.href}
      target="_blank"
      rel={rel}
      onClick={log}
      // 가운데 버튼으로 새 탭을 열면 click 대신 auxclick이 온다.
      onAuxClick={(event) => {
        if (event.button === 1) log();
      }}
    >
      {offer.label} <span className="affiliate-partner">on {offer.partnerName}</span>
      <Icon name="arrow" size={17} />
      <span className="visually-hidden">(ad, opens in a new tab)</span>
    </a>
  );
}
