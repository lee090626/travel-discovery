import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AffiliateLink, Breadcrumbs, PlaceList, RegionBanner, RegionThemeNav } from "@/components/travel-ui";
import { getAvailableRegions, getRegion, getRegionItems, getRegionThemeItems, getTheme, getListedThemeGroups } from "@/lib/travel";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries, themeSearchLabel } from "@/lib/seo";
import { countLabel, regionThemeSummary } from "@/lib/summary";

type PageProps = { params: Promise<{ region: string; theme: string }> };

export async function generateStaticParams() {
  const regions = await getAvailableRegions();
  const groups = await Promise.all(regions.map(async (region) => ({
    region,
    items: await getRegionItems(region.slug),
  })));
  return groups.flatMap(({ region, items }) =>
    getListedThemeGroups(items)
      .map((group) => ({ region: region.slug, theme: group.theme.slug })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { region: regionSlug, theme: themeSlug } = await params;
  const region = getRegion(regionSlug);
  const theme = getTheme(themeSlug);
  if (!region || !theme) return pageMetadata("지역 테마 여행", "지역과 테마에 맞는 여행 정보를 둘러보세요.", "/regions");
  const label = themeSearchLabel(theme.slug);
  const items = getRegionThemeItems(await getRegionItems(regionSlug), themeSlug);
  return pageMetadata(
    (region.shortName || region.name) + " " + label + " " + countLabel(items),
    regionThemeSummary(region.name, label, items),
    "/regions/" + regionSlug + "/" + themeSlug,
  );
}

export default async function RegionThemePage({ params }: PageProps) {
  const { region: regionSlug, theme: themeSlug } = await params;
  const region = getRegion(regionSlug);
  const theme = getTheme(themeSlug);
  if (!region || !theme) notFound();

  const regionItems = await getRegionItems(regionSlug);
  const items = getRegionThemeItems(regionItems, themeSlug);
  const themeGroups = getListedThemeGroups(regionItems);
  if (!themeGroups.some((group) => group.theme.slug === themeSlug)) notFound();

  const label = themeSearchLabel(theme.slug);
  const heading = (region.shortName || region.name) + " " + label;
  const summary = regionThemeSummary(region.name, label, items);

  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: heading, description: summary, entries: placeEntries(items), modified: latestUpdate(items), crumbs: [
        { name: "지역별", path: "/regions" },
        { name: region.name, path: "/regions/" + regionSlug },
        { name: theme.name, path: "/regions/" + regionSlug + "/" + themeSlug },
      ] })} />
      <Breadcrumbs items={[
        { label: "지역별", href: "/regions" },
        { label: region.name, href: "/regions/" + regionSlug },
        { label: theme.name },
      ]} />
      <RegionBanner
        title={heading}
        description={summary}
      />
      <RegionThemeNav regionSlug={regionSlug} themes={themeGroups.map((group) => group.theme)} current={themeSlug} />
      <section className="content-section last-section" aria-label="장소 목록">
        <PlaceList items={items} hideRegion hideTheme />
      </section>
      <AffiliateLink regionSlug={regionSlug} regionName={region.name} />
    </div>
  );
}
