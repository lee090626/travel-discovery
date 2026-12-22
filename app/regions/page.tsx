import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { RegionCard, Breadcrumbs } from "@/components/travel-ui";
import { getAllTravelItems, getAvailableRegions } from "@/lib/travel";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [regions, items] = await Promise.all([getAvailableRegions(), getAllTravelItems()]);
  return pageMetadata(
    "지역별 국내 여행지",
    regions.map((region) => region.shortName || region.name).join(", ") + " " + regions.length + "개 시·도의 여행지와 축제·행사 " + items.length.toLocaleString("ko-KR") + "곳을 지역별로 둘러보세요.",
    "/regions",
  );
}

export default async function RegionsPage() {
  const [regions, items] = await Promise.all([getAvailableRegions(), getAllTravelItems()]);
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: "지역별", entries: regions.map((region) => ({ name: region.name, path: "/regions/" + region.slug })), crumbs: [{ name: "지역별", path: "/regions" }] })} />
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
