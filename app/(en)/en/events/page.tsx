import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { EnglishOffers } from "@/components/en-offers";
import { Breadcrumbs, PlaceList, SectionHeading } from "@/components/travel-ui";
import { dateEn, periodEn } from "@/lib/en-labels";
import { getEnglishItems } from "@/lib/en-travel";
import { JsonLd, latestUpdate, listingJsonLd, pageMetadata, placeEntries } from "@/lib/seo";
import { groupEventsByDate } from "@/lib/travel";

function load() {
  const all = getEnglishItems().filter((item) => item.themeSlug === "events");
  const { saturday, sunday, weekend, nextMonth } = groupEventsByDate(all);
  const shown = new Set([...weekend, ...nextMonth].map((item) => item.id));
  const later = all.filter((item) => !shown.has(item.id)).sort((a, b) => (a.eventStartDate || "").localeCompare(b.eventStartDate || ""));
  const items = [...weekend, ...nextMonth, ...later];
  const weekendLabel = dateEn(saturday, false) + " – " + dateEn(sunday);
  const summary = items.length
    ? items.length + " festivals and events in Korea, " + weekend.length + " of them this weekend (" + weekendLabel + "). Coming up: "
      + ([...nextMonth, ...later, ...weekend].slice(0, 3).map((item) => item.title + " (" + item.regionName + ", " + periodEn(item) + ")").join("; ")) + "."
    : "No upcoming festivals are listed in English right now.";
  return { weekend, nextMonth, later, items, weekendLabel, summary };
}

const TITLE = "Korea Festivals & Events: This Weekend and Upcoming";

export function generateMetadata(): Metadata {
  const { items, summary } = load();
  const metadata = pageMetadata(TITLE, summary, "/events", undefined, "en");
  return items.length ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default function EnglishEventsPage() {
  const { weekend, nextMonth, later, items, weekendLabel, summary } = load();
  const sections = [
    { id: "weekend", title: "This weekend, " + weekendLabel, items: weekend },
    { id: "next-month", title: "Starting within 30 days", items: nextMonth },
    { id: "later", title: "Later", items: later },
  ].filter((section) => section.items.length);
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: TITLE, description: summary, entries: placeEntries(items), modified: latestUpdate(items), crumbs: [{ name: "Festivals", path: "/events" }], locale: "en" })} />
      <Breadcrumbs items={[{ label: "Festivals" }]} locale="en" />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="" width={160} height={160} />
        <Heading level={1}>Festivals in Korea</Heading>
        <Text as="p">{summary}</Text>
      </header>
      {sections.map((section) => (
        <section key={section.id} className="content-section">
          <SectionHeading title={section.title} />
          <PlaceList items={section.items} listId={section.id} hideTheme locale="en" />
        </section>
      ))}
      <EnglishOffers />
    </div>
  );
}
