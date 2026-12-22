import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AffiliateLink, Breadcrumbs, PlaceList, RegionBanner, RegionThemeNav } from "@/components/travel-ui";
import { getAvailableRegions, getRegion, getRegionItems, getListedThemeGroups, type Region } from "@/lib/travel";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries } from "@/lib/seo";
import { regionSummary } from "@/lib/summary";

type PageProps = { params: Promise<{ region: string }> };

async function describeRegion(region: Region) {
  const items = await getRegionItems(region.slug);
  const themes = getListedThemeGroups(items).map((group) => ({ name: group.theme.name, count: group.items.length }));
  return (region.summary ? region.summary + " " : "") + regionSummary(region.name, themes, items);
}

export async function generateStaticParams() {
  return (await getAvailableRegions()).map((region) => ({ region: region.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { region: slug } = await params;
  const region = getRegion(slug);
  if (!region) return pageMetadata("지역별 여행지", "지역별 국내 여행 정보를 둘러보세요.", "/regions");
  return pageMetadata((region.shortName || region.name) + " 가볼만한 곳 · 여행지 추천", await describeRegion(region), "/regions/" + slug);
}

export default async function RegionPage({ params }: PageProps) {
  const { region: slug } = await params;
  const region = getRegion(slug);
  if (!region) notFound();

  const items = await getRegionItems(slug);
  if (!items.length) notFound();

  const themeGroups = getListedThemeGroups(items);
  const name = (region.shortName || region.name) + " 가볼만한 곳";
  const description = await describeRegion(region);
  const jsonLd = listingJsonLd({
    name,
    description,
    entries: placeEntries(items),
    crumbs: [{ name: "지역별", path: "/regions" }, { name: region.name, path: "/regions/" + slug }],
    modified: latestUpdate(items),
  });
  return (
    <div className="page-container listing-page">
      <JsonLd data={jsonLd} />
      <Breadcrumbs items={[{ label: "지역별", href: "/regions" }, { label: region.name }]} />
      <RegionBanner
        title={name}
        description={description}
      />
      <RegionThemeNav regionSlug={slug} themes={themeGroups.map((group) => group.theme)} />

      <section className="content-section last-section" aria-label="장소 목록">
        <PlaceList items={items} hideRegion />
      </section>
      <AffiliateLink regionSlug={slug} regionName={region.name} />
    </div>
  );
}
