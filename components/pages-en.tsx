import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { listing, type Page, placePage } from "@/components/page";
import { CardGrid, EnglishOffers, JsonLd, Mascot, Pills, PlaceList, Section } from "@/components/ui";
import { getAllEnglishPlaces, getEnglishItems, getEnglishPages, getEnglishRegions, getEnglishThemes } from "@/lib/en-travel";
import { dateEn, localPath, periodEn } from "@/lib/format";
import { districtEn, homeJsonLd, pageMetadata } from "@/lib/seo";
import { listSummaryEn } from "@/lib/summary";
import { groupEventsByDate, inRegion, REGIONS } from "@/lib/travel";

const locale = "en";
const all = getEnglishItems();
const regions = getEnglishRegions();
const themes = getEnglishThemes();
const festivals = all.filter((item) => item.themeSlug === "events");
const { saturday, sunday, weekend, nextMonth } = groupEventsByDate(all);
const REGION_INDEX = { name: "Regions", path: "/regions" };
/** 사이트맵과 hreflang이 같은 목록을 보도록, 색인 여부는 lib/en-travel.ts 한 곳에서 정한다. */
const isIndexed = (path: string) => getEnglishPages().includes(localPath(path, locale));

const HOME_TITLE = "Korea Travel Guide: Places to Visit & Festivals | Bbolbbol";
const homeDescription = all.length - festivals.length + " places to visit and " + festivals.length + " current or upcoming festivals in Korea, with addresses in English and Korean, dates and nearby stops. Based on Korea Tourism Organization data.";
// 일 년 내내 이어지는 상설 공연보다 곧 끝나는 축제를 먼저 보여 준다.
const soon = [...weekend, ...nextMonth].sort((a, b) => (a.eventEndDate || "").localeCompare(b.eventEndDate || "") || (b.eventStartDate || "").localeCompare(a.eventStartDate || "")).slice(0, 6);

const home: Page = {
  path: "/",
  metadata: { ...pageMetadata(HOME_TITLE, homeDescription, "/", undefined, locale), title: { absolute: HOME_TITLE } },
  sitemap: { changeFrequency: "weekly", priority: 0.7 },
  body: () => (
    <div className="page-container listing-page">
      <JsonLd data={homeJsonLd(locale, homeDescription)} />
      <header className="page-intro">
        <Mascot name="mascot" locale={locale} />
        <div><Heading level={1}>Where to go in Korea</Heading></div>
      </header>
      <nav className="page-tabs" aria-label="Browse by region"><Pills links={regions.map(({ slug, name, items }) => ({ href: "/en/regions/" + slug, label: name + " " + items.length }))} /></nav>
      <div className="home-columns">
        {soon.length ? <Section className="compact" title="Festivals on now and next" href="/en/events" linkLabel="All festivals"><PlaceList items={soon} listId="events" hideTheme locale={locale} /></Section> : null}
        <Section className="compact" title="Places to visit" href="/en/regions" linkLabel="All regions"><PlaceList items={all.filter((item) => item.themeSlug !== "events" && item.imageUrl).slice(0, 8)} listId="places" locale={locale} /></Section>
      </div>
      <Section className="last-section" title="Browse by interest"><Pills links={themes.map(({ theme }) => ({ href: "/en/themes/" + theme.slug, label: theme.en }))} /></Section>
      <Text as="p" className="page-about">{homeDescription}</Text>
    </div>
  ),
};

const regionIndex = listing({
  locale, title: "Korea by Region: Places to Visit & Festivals", crumbs: [REGION_INDEX], entries: regions.map(({ slug, name }) => ({ name, path: "/regions/" + slug })),
  description: "Places to visit and festivals in " + regions.map(({ name, items }) => name + " (" + items.length + ")").join(", ") + ".",
  mascot: "mascot-map", heading: "Explore Korea by region",
  content: () => <Section className="last-section" label="Regions"><CardGrid cards={regions.map(({ slug, name, items }) => ({ href: "/en/regions/" + slug, title: name, count: items.length + " places" }))} /></Section>,
});

const regionPages = regions.map(({ slug, name, items }) => listing({
  locale, title: "Things to Do in " + name + ": Places & Festivals", crumbs: [REGION_INDEX, { name, path: "/regions/" + slug }], items, description: listSummaryEn("in " + name, items),
  heading: "Things to do in " + name,
  content: () => (
    <>
      <Section className="last-section" label="Places"><PlaceList items={items} hideRegion locale={locale} /></Section>
      <EnglishOffers regionSlug={slug} regionName={name} />
    </>
  ),
}));

const themePages = themes.map(({ theme, items }) => {
  // 한국어 테마 페이지처럼 지역마다 일부만 싣고 나머지는 지역 페이지로 잇는다.
  const sections = REGIONS.map((region) => ({ region, items: inRegion(items, region.slug).slice(0, 12) })).filter((section) => section.items.length);
  const title = theme.en + " in Korea";
  return listing({
    locale, title, crumbs: [{ name: theme.en, path: "/themes/" + theme.slug }], items, entries: sections.flatMap((section) => section.items.map((item) => ({ name: item.title, path: "/places/" + item.id }))), description: listSummaryEn("in Korea", items),
    heading: title,
    content: () => sections.map(({ region, items: shown }) => <Section key={region.slug} title={region.en}><PlaceList items={shown} listId={region.slug} hideRegion hideTheme locale={locale} /></Section>),
  });
});

const later = festivals.filter((item) => !weekend.includes(item) && !nextMonth.includes(item)).sort((a, b) => (a.eventStartDate || "").localeCompare(b.eventStartDate || ""));
const weekendLabel = dateEn(saturday, false) + " – " + dateEn(sunday);
const upcoming = [...nextMonth, ...later, ...weekend].slice(0, 3).map((item) => item.title + " (" + item.regionName + ", " + periodEn(item) + ")").join("; ");
const events = listing({
  locale, title: "Korea Festivals & Events: This Weekend and Upcoming", crumbs: [{ name: "Festivals", path: "/events" }], items: [...weekend, ...nextMonth, ...later], noindex: !isIndexed("/events"),
  description: festivals.length ? festivals.length + " festivals and events in Korea, " + weekend.length + " of them this weekend (" + weekendLabel + "). Coming up: " + upcoming + "." : "No upcoming festivals are listed in English right now.",
  mascot: "mascot", heading: "Festivals in Korea",
  content: () => (
    <>
      {weekend.length ? <Section title={"This weekend, " + weekendLabel}><PlaceList items={weekend} listId="weekend" hideTheme locale={locale} /></Section> : null}
      {nextMonth.length ? <Section title="Starting within 30 days"><PlaceList items={nextMonth} listId="next-month" hideTheme locale={locale} /></Section> : null}
      {later.length ? <Section title="Later"><PlaceList items={later} listId="later" hideTheme locale={locale} /></Section> : null}
      <EnglishOffers />
    </>
  ),
});

const placePages = getAllEnglishPlaces().map((item) => placePage({
  locale, item, ended: item.ended, indexed: isIndexed("/places/" + item.id), all, isRelated: (other) => other.regionSlug === item.regionSlug, relatedTitle: "More in " + item.regionName,
  facts: [
    { label: "Dates", value: periodEn(item) },
    ...(item.visitInfo ?? []),
    { label: "Address", value: item.address },
    // 택시 기사나 지도 앱에 그대로 보여 줄 수 있는 한국어 이름과 주소.
    { label: "In Korean", value: [item.korean?.title, item.korean?.address].filter(Boolean).join(", "), lang: "ko" },
    { label: "Phone", value: item.telephone },
  ],
  endedNote: <>This event has ended. <Link href="/en/events">See current festivals</Link></>,
  offers: item.ended ? null : <EnglishOffers regionSlug={item.regionSlug} regionName={item.regionName} district={districtEn(item)} isEvent={item.themeSlug === "events"} />,
}));

export const englishPages: Page[] = [home, regionIndex, events, ...regionPages, ...themePages, ...placePages];
