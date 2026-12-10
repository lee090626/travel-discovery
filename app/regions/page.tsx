import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { RegionCard, Breadcrumbs } from "@/components/travel-ui";
import { getAllTravelItems, getAvailableRegions } from "@/lib/travel";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "지역별 여행지",
  "여행지가 있는 지역을 고르고 한국관광공사 관광 정보를 둘러보세요.",
  "/regions",
);

export default async function RegionsPage() {
  const [regions, items] = await Promise.all([getAvailableRegions(), getAllTravelItems()]);
  return (
    <div className="page-container listing-page">
      <Breadcrumbs items={[{ label: "지역별" }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot-map.webp" alt="지도를 펼친 뽈뽈이" width={160} height={160} />
        <Heading level={1}>지역을 고르면,<br />여행이 조금 쉬워져요.</Heading>
        <Text as="p">{regions.length}개 시·도 가운데 골라 보세요.</Text>
      </header>
      <section className="content-section" aria-label="지역 목록">
        <div className="region-grid region-grid-large">
          {regions.map((region, index) => (
            <RegionCard
              key={region.slug}
              index={index}
              region={region}
              count={items.filter((item) => item.regionSlug === region.slug).length}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
