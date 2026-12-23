import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnglishOffers } from "@/components/en-offers";
import { Breadcrumbs, PlaceList } from "@/components/travel-ui";
import { getEnglishRegions } from "@/lib/en-travel";
import { listSummaryEn } from "@/lib/en-summary";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries } from "@/lib/seo";

type PageProps = { params: Promise<{ region: string }> };

function find(slug: string) {
  const region = getEnglishRegions().find((entry) => entry.slug === slug);
  return region && { ...region, title: "Things to Do in " + region.name + ": Places & Festivals", summary: listSummaryEn("in " + region.name, region.items) };
}

export function generateStaticParams() {
  return getEnglishRegions().map((region) => ({ region: region.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { region: slug } = await params;
  const region = find(slug);
  return region ? pageMetadata(region.title, region.summary, "/regions/" + slug, undefined, "en") : {};
}

export default async function EnglishRegionPage({ params }: PageProps) {
  const region = find((await params).region);
  if (!region) notFound();
  const { slug, name, items, summary } = region;
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: region.title, description: summary, entries: placeEntries(items), modified: latestUpdate(items), crumbs: [{ name: "Regions", path: "/regions" }, { name, path: "/regions/" + slug }], locale: "en" })} />
      <Breadcrumbs items={[{ label: "Regions", href: "/en/regions" }, { label: name }]} locale="en" />
      <header className="page-intro">
        <Heading level={1}>{"Things to do in " + name}</Heading>
        <Text as="p">{summary}</Text>
      </header>
      <section className="content-section last-section" aria-label="Places">
        <PlaceList items={items} hideRegion locale="en" />
      </section>
      <EnglishOffers regionSlug={slug} regionName={name} />
    </div>
  );
}
