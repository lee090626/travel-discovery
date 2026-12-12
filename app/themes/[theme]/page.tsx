import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Breadcrumbs, PlaceList } from "@/components/travel-ui";
import { getAllTravelItems, getTheme, getListedThemeGroups } from "@/lib/travel";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";
import { ShareButton } from "@/components/share-button";

type PageProps = { params: Promise<{ theme: string }> };

export async function generateStaticParams() {
  const groups = getListedThemeGroups(await getAllTravelItems());
  return groups.map((group) => ({ theme: group.theme.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { theme: slug } = await params;
  const theme = getTheme(slug);
  if (!theme) return pageMetadata("테마별 여행지", "관심 있는 주제로 국내 여행지를 찾아보세요.", "/themes");
  return pageMetadata(theme.name + " 여행지", theme.description, "/themes/" + slug);
}

export default async function ThemePage({ params }: PageProps) {
  const { theme: slug } = await params;
  const theme = getTheme(slug);
  if (!theme) notFound();
  const group = getListedThemeGroups(await getAllTravelItems()).find((item) => item.theme.slug === slug);
  if (!group) notFound();

  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd(theme.name + " 여행지", group.items, [{ name: "테마별", path: "/themes" }, { name: theme.name, path: "/themes/" + slug }])} />
      <Breadcrumbs items={[{ label: "테마별", href: "/themes" }, { label: theme.name }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="뽈뽈이" width={160} height={160} />
        <Heading level={1}>{theme.name}<br />여행지를 찾아봐요.</Heading>
        <Text as="p">{theme.description} {new Set(group.items.map((item) => item.regionSlug)).size}개 지역, {group.items.length}곳이에요.</Text>
        <ShareButton title={theme.name + " 여행지"} />
      </header>
      <section className="content-section last-section" aria-label="장소 목록">
        <PlaceList items={group.items} hideTheme />
      </section>
    </div>
  );
}
