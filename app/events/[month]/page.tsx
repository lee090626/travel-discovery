import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { AffiliateLink, Breadcrumbs, RegionStayLinks, PlaceList, SectionHeading } from "@/components/travel-ui";
import { getAllTravelItems, getListedEventMonths, getMonthEvents, monthLabel, REGIONS } from "@/lib/travel";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries } from "@/lib/seo";
import { eventsSummary } from "@/lib/summary";
import { ShareButton } from "@/components/share-button";

type PageProps = { params: Promise<{ month: string }> };

export async function generateStaticParams() {
  return getListedEventMonths(await getAllTravelItems()).map(({ month }) => ({ month }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { month } = await params;
  const label = monthLabel(month);
  return pageMetadata(label + " 전국 축제·행사 일정", eventsSummary(label, getMonthEvents(await getAllTravelItems(), month)), "/events/" + month);
}

export default async function MonthEventsPage({ params }: PageProps) {
  const { month } = await params;
  const events = getListedEventMonths(await getAllTravelItems()).find((group) => group.month === month)?.items;
  if (!events) notFound();
  const label = monthLabel(month);
  const groups = REGIONS.map((region) => ({ region, items: events.filter((item) => item.regionSlug === region.slug) }))
    .filter((group) => group.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length);

  const summary = eventsSummary(label, events);

  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: label + " 축제·행사", description: summary, entries: placeEntries(events), modified: latestUpdate(events), crumbs: [{ name: "이번 주말 행사", path: "/events" }, { name: label, path: "/events/" + month }] })} />
      <Breadcrumbs items={[{ label: "이번 주말 행사", href: "/events" }, { label }]} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="뽈뽈이" width={160} height={160} />
        <Heading level={1}>{label}에 열리는<br />축제·행사를 모았어요.</Heading>
        <Text as="p">{summary} 한국관광공사 정보를 매일 새로 받아요.</Text>
        <ShareButton title={label + " 축제·행사"} />
      </header>
      <AffiliateLink showStay={false} />
      <RegionStayLinks regions={groups.map(({ region }) => region)} />
      {groups.map(({ region, items }, index) => (
        <section key={region.slug} className={"content-section" + (index === groups.length - 1 ? " last-section" : "")}>
          <SectionHeading title={region.name} titleHref={"/regions/" + region.slug} description={items.length + "개"} />
          <PlaceList items={items} listId={region.slug} hideRegion hideTheme />
        </section>
      ))}
    </div>
  );
}
