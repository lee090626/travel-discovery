import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnglishOffers } from "@/components/en-offers";
import { Breadcrumbs, NearbyList, PlaceGallery, PlaceList, SourceNote } from "@/components/travel-ui";
import { periodEn, THEME_NAMES_EN } from "@/lib/en-labels";
import { getAllEnglishPlaces, getEnglishItems, getEnglishPlace, getEnglishRegions } from "@/lib/en-travel";
import { districtEn, JsonLd, pageMetadata, placeDescriptionEn, placeJsonLd, placeTitleEn } from "@/lib/seo";
import { getNearbyItems } from "@/lib/travel";

type PageProps = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return getAllEnglishPlaces().map((item) => ({ id: item.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const item = getEnglishPlace(id);
  if (!item) return {};
  const title = (item.ended ? "[Ended] " : "") + placeTitleEn(item);
  const metadata = pageMetadata(title, placeDescriptionEn(item), "/places/" + id, item.imageLicense ? item.imageUrl : undefined, "en");
  return item.indexable ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function EnglishPlacePage({ params }: PageProps) {
  const item = getEnglishPlace((await params).id);
  if (!item) notFound();

  const all = getEnglishItems();
  const nearby = getNearbyItems(item, all);
  const nearbyIds = new Set(nearby.map((entry) => entry.item.id));
  const related = all.filter((entry) => entry.regionSlug === item.regionSlug && entry.id !== item.id && !nearbyIds.has(entry.id)).slice(0, 4);
  const hasRegionPage = getEnglishRegions().some((region) => region.slug === item.regionSlug);
  const period = periodEn(item);
  const facts: { label: string; value: string; lang?: string }[] = [
    ...(period ? [{ label: "Dates", value: period }] : []),
    ...(item.visitInfo || []),
    ...(item.address ? [{ label: "Address", value: item.address }] : []),
    // 택시 기사나 지도 앱에 그대로 보여 줄 수 있는 한국어 이름과 주소.
    ...(item.korean ? [{ label: "In Korean", value: [item.korean.title, item.korean.address].filter(Boolean).join(", "), lang: "ko" }] : []),
    ...(item.telephone ? [{ label: "Phone", value: item.telephone }] : []),
  ];
  return (
    <div className="page-container detail-page">
      <JsonLd data={placeJsonLd(item, "en")} />
      <Breadcrumbs items={[
        { label: "Regions", href: "/en/regions" },
        ...(hasRegionPage ? [{ label: item.regionName, href: "/en/regions/" + item.regionSlug }] : []),
        { label: item.title },
      ]} locale="en" />
      <article>
        <header className="detail-heading">
          <div className="detail-tags">
            {hasRegionPage ? null : <span className="tag-region">{item.regionName}</span>}
            <span className="tag-theme">{THEME_NAMES_EN[item.themeSlug]}</span>
            {period ? <span>{period}</span> : null}
          </div>
          <Heading level={1}>{item.title}</Heading>
        </header>
        {item.ended ? (
          <div className="planning-note ended-notice" role="status">
            <Text as="p">This event has ended. <Link href="/en/events">See current festivals</Link></Text>
          </div>
        ) : null}
        <PlaceGallery item={item} locale="en" />
        <div className="detail-body">
          {item.description ? <Text as="p" className="detail-description">{item.description}</Text> : null}
          <div className="detail-cards">
            <section className="place-facts" aria-labelledby="place-facts-title">
              <Heading level={2} id="place-facts-title">Visitor information</Heading>
              <dl>
                {facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd lang={fact.lang}>{fact.value}</dd></div>)}
                {item.homepageUrl ? (
                  <div>
                    <dt>Website</dt>
                    <dd><Link href={item.homepageUrl} target="_blank" rel="noopener noreferrer" isExternalLink>{new URL(item.homepageUrl).hostname.replace(/^www\./, "")}</Link></dd>
                  </div>
                ) : null}
              </dl>
            </section>
          </div>
          {item.ended ? null : <EnglishOffers regionSlug={item.regionSlug} regionName={item.regionName} district={districtEn(item)} isEvent={item.themeSlug === "events"} />}
          <SourceNote item={item} locale="en" />
          {nearby.length ? (
            <section className="content-section" aria-labelledby="place-nearby-title">
              <Heading level={2} id="place-nearby-title">{"Near " + item.title}</Heading>
              <NearbyList entries={nearby} locale="en" />
            </section>
          ) : null}
          {related.length ? (
            <section className="content-section" aria-labelledby="place-related-title">
              <Heading level={2} id="place-related-title">{"More in " + item.regionName}</Heading>
              <PlaceList items={related} listId="related" hideRegion locale="en" />
            </section>
          ) : null}
        </div>
      </article>
    </div>
  );
}
