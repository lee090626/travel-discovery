import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Breadcrumbs, CollectionCard } from "@/components/travel-ui";
import { getCollections } from "@/lib/collections";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "뽈뽈이가 고른 여행지 모음",
  "비 오는 날 갈 만한 곳, 걷기 좋은 역사 산책길처럼 상황별로 골라 둔 국내 여행지 모음이에요.",
  "/collections",
);

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: "여행지 모음", entries: collections.map(({ collection }) => ({ name: collection.title, path: "/collections/" + collection.slug })), crumbs: [{ name: "여행지 모음", path: "/collections" }] })} />
      <Breadcrumbs items={[{ label: "여행지 모음" }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot-map.webp" alt="지도를 펼친 뽈뽈이" width={160} height={160} />
        <Heading level={1}>뽈뽈이가 골라 둔<br />여행지 모음이에요.</Heading>
        <Text as="p">비 오는 날, 아이와 가는 날처럼 상황에 맞춰 {collections.length}가지로 묶었어요.</Text>
      </header>
      <section className="content-section last-section" aria-label="모음 목록">
        <div className="region-grid collection-grid">
          {collections.map(({ collection, items }, index) => (
            <CollectionCard key={collection.slug} index={index} slug={collection.slug} title={collection.title} summary={collection.summary} count={items.length} />
          ))}
        </div>
      </section>
    </div>
  );
}
