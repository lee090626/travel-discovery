import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Breadcrumbs, PlaceList, SectionHeading } from "@/components/travel-ui";
import { getAllTravelItems, getListedThemeGroups, getRegionThemeItems, getTheme, MIN_LISTED_THEME_ITEMS, REGIONS } from "@/lib/travel";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries, themeSearchLabel } from "@/lib/seo";
import { countLabel, themeSummary } from "@/lib/summary";
import { ShareButton } from "@/components/share-button";

// 전국 목록을 한 페이지에 다 실으면 HTML이 3MB까지 커져 검색엔진이 뒷부분을 읽지 않는다.
// 지역마다 일부만 보여 주고 나머지는 지역·테마 페이지로 잇는다.
const REGION_PREVIEW = 6;

type PageProps = { params: Promise<{ theme: string }> };

export async function generateStaticParams() {
  const groups = getListedThemeGroups(await getAllTravelItems());
  return groups.map((group) => ({ theme: group.theme.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { theme: slug } = await params;
  const theme = getTheme(slug);
  if (!theme) return pageMetadata("테마별 여행지", "관심 있는 주제로 국내 여행지를 찾아보세요.", "/themes");
  const items = getRegionThemeItems(await getAllTravelItems(), slug);
  return pageMetadata("전국 " + themeSearchLabel(theme.slug) + " " + countLabel(items), theme.description + " " + themeSummary(items), "/themes/" + slug);
}

export default async function ThemePage({ params }: PageProps) {
  const { theme: slug } = await params;
  const theme = getTheme(slug);
  if (!theme) notFound();
  const group = getListedThemeGroups(await getAllTravelItems()).find((item) => item.theme.slug === slug);
  if (!group) notFound();

  const summary = themeSummary(group.items);
  const sections = REGIONS.map((region) => ({ region, items: getRegionThemeItems(group.items.filter((item) => item.regionSlug === region.slug), slug) }))
    .filter((section) => section.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length)
    .map((section) => ({ ...section, shown: section.items.slice(0, REGION_PREVIEW) }));

  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: "전국 " + themeSearchLabel(theme.slug), description: theme.description + " " + summary, entries: placeEntries(sections.flatMap((section) => section.shown)), modified: latestUpdate(group.items), crumbs: [{ name: "테마별", path: "/themes" }, { name: theme.name, path: "/themes/" + slug }] })} />
      <Breadcrumbs items={[{ label: "테마별", href: "/themes" }, { label: theme.name }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="뽈뽈이" width={160} height={160} />
        <Heading level={1}>{theme.name}<br />여행지를 찾아봐요.</Heading>
        <Text as="p">{theme.description} {summary}</Text>
        <ShareButton title={theme.name + " 여행지"} />
      </header>
      {sections.map(({ region, items, shown }, index) => {
        // 지역·테마 페이지는 장소가 충분할 때만 있으므로, 없으면 링크하지 않는다.
        const href = items.length >= MIN_LISTED_THEME_ITEMS ? "/regions/" + region.slug + "/" + slug : undefined;
        return (
          <section key={region.slug} className={"content-section" + (index === sections.length - 1 ? " last-section" : "")}>
            <SectionHeading title={region.name} titleHref={href} href={href} linkLabel={countLabel(items) + " 모두 보기"} />
            <PlaceList items={shown} listId={region.slug} hideRegion hideTheme />
          </section>
        );
      })}
    </div>
  );
}
