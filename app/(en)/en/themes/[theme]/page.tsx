import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs, PlaceList, SectionHeading } from "@/components/travel-ui";
import { REGION_NAMES_EN, THEME_NAMES_EN } from "@/lib/en-labels";
import { getEnglishThemes } from "@/lib/en-travel";
import { listSummaryEn } from "@/lib/en-summary";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries } from "@/lib/seo";
import { REGIONS } from "@/lib/travel";

// 한국어 테마 페이지와 같은 이유로, 지역마다 일부만 싣고 나머지는 지역 페이지로 잇는다.
const REGION_PREVIEW = 12;

type PageProps = { params: Promise<{ theme: string }> };

function find(slug: string) {
  const group = getEnglishThemes().find((entry) => entry.theme.slug === slug);
  if (!group) return undefined;
  const name = THEME_NAMES_EN[group.theme.slug];
  return { name, items: group.items, title: name + " in Korea", summary: listSummaryEn("in Korea", group.items) };
}

export function generateStaticParams() {
  return getEnglishThemes().map(({ theme }) => ({ theme: theme.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { theme: slug } = await params;
  const theme = find(slug);
  return theme ? pageMetadata(theme.title, theme.summary, "/themes/" + slug, undefined, "en") : {};
}

export default async function EnglishThemePage({ params }: PageProps) {
  const { theme: slug } = await params;
  const theme = find(slug);
  if (!theme) notFound();
  const sections = REGIONS.map(({ slug: region }) => ({ region, items: theme.items.filter((item) => item.regionSlug === region).slice(0, REGION_PREVIEW) }))
    .filter((section) => section.items.length);
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: theme.title, description: theme.summary, entries: placeEntries(sections.flatMap((section) => section.items)), modified: latestUpdate(theme.items), crumbs: [{ name: theme.name, path: "/themes/" + slug }], locale: "en" })} />
      <Breadcrumbs items={[{ label: theme.name }]} locale="en" />
      <header className="page-intro">
        <Heading level={1}>{theme.title}</Heading>
        <Text as="p">{theme.summary}</Text>
      </header>
      {sections.map(({ region, items }) => (
        <section key={region} className="content-section">
          <SectionHeading title={REGION_NAMES_EN[region]} />
          <PlaceList items={items} listId={region} hideRegion hideTheme locale="en" />
        </section>
      ))}
    </div>
  );
}
