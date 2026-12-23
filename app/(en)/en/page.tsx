import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { PlaceList, SectionHeading, ThemePill } from "@/components/travel-ui";
import { THEME_NAMES_EN } from "@/lib/en-labels";
import { getEnglishItems, getEnglishRegions, getEnglishThemes } from "@/lib/en-travel";
import { homeJsonLdEn, JsonLd, pageMetadata } from "@/lib/seo";
import { groupEventsByDate } from "@/lib/travel";

const TITLE = "Korea Travel Guide: Places to Visit & Festivals | Bbolbbol";

function description() {
  const items = getEnglishItems();
  const events = items.filter((item) => item.themeSlug === "events").length;
  return items.length - events + " places to visit and " + events + " current or upcoming festivals in Korea, with addresses in English and Korean, dates and nearby stops. Based on Korea Tourism Organization data.";
}

export function generateMetadata(): Metadata {
  return { ...pageMetadata(TITLE, description(), "/", undefined, "en"), title: { absolute: TITLE } };
}

export default function EnglishHomePage() {
  const items = getEnglishItems();
  const regions = getEnglishRegions();
  const themes = getEnglishThemes();
  const { weekend, nextMonth } = groupEventsByDate(items);
  // 일 년 내내 이어지는 상설 공연보다 곧 끝나는 축제를 먼저 보여 준다.
  const events = [...weekend, ...nextMonth].toSorted((a, b) => (a.eventEndDate || "").localeCompare(b.eventEndDate || "") || (b.eventStartDate || "").localeCompare(a.eventStartDate || "")).slice(0, 4);
  const places = items.filter((item) => item.themeSlug !== "events" && item.imageUrl && item.imageLicense).slice(0, 8);
  return (
    <div className="page-container listing-page">
      <JsonLd data={homeJsonLdEn(description())} />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot.webp" alt="" width={160} height={160} />
        <Heading level={1}>Where to go in Korea</Heading>
        <Text as="p">{description()}</Text>
      </header>
      {events.length ? (
        <section className="content-section">
          <SectionHeading title="Festivals on now and coming up" href="/en/events" linkLabel="All festivals" />
          <PlaceList items={events} listId="events" hideTheme locale="en" />
        </section>
      ) : null}
      {regions.length ? (
        <section className="content-section">
          <SectionHeading title="Browse by region" href="/en/regions" linkLabel="All regions" />
          <div className="theme-pills">
            {regions.map((region) => <ThemePill key={region.slug} href={"/en/regions/" + region.slug} label={region.name + " · " + region.items.length} />)}
          </div>
        </section>
      ) : null}
      {themes.length ? (
        <section className="content-section">
          <SectionHeading title="Browse by interest" />
          <div className="theme-pills">
            {themes.map(({ theme }) => <ThemePill key={theme.slug} href={"/en/themes/" + theme.slug} label={THEME_NAMES_EN[theme.slug]} />)}
          </div>
        </section>
      ) : null}
      {places.length ? (
        <section className="content-section last-section">
          <SectionHeading title="Places to visit" />
          <PlaceList items={places} listId="places" locale="en" />
        </section>
      ) : null}
    </div>
  );
}
