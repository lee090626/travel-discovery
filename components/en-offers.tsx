import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { AffiliateOfferLink } from "@/components/affiliate-offer-link";
import { EN_AFFILIATE_REL, englishOffers } from "@/lib/affiliate";

export function EnglishOffers(props: Parameters<typeof englishOffers>[0]) {
  const offers = englishOffers(props);
  if (!offers.length) return null;
  return (
    <aside className="affiliate-note" aria-labelledby="affiliate-title">
      <Heading level={2} id="affiliate-title" className="small-heading">Plan your visit</Heading>
      {offers.map((offer) => <AffiliateOfferLink key={offer.kind} offer={offer} rel={EN_AFFILIATE_REL} />)}
      <Text as="p">Ad · We may earn a commission if you book through these links, at no extra cost to you.</Text>
    </aside>
  );
}
