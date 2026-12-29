import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata, MetadataRoute } from "next";
import { notFound } from "next/navigation";
import { domainToUnicode } from "node:url";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Breadcrumbs, JsonLd, Mascot, type MascotName, PlaceList, PlacePhoto, SourceNote } from "@/components/ui";
import { ShareButton } from "@/components/widgets";
import { directions, eventPeriod, type Locale, parseDate, periodEn } from "@/lib/format";
import { type Crumb, latestUpdate, listingJsonLd, NOINDEX, pageMetadata, placeCrumbs, placeDescription, placeDescriptionEn, placeJsonLd, placeTitle, placeTitleEn } from "@/lib/seo";
import { getNearbyItems, getTheme, type TravelItem } from "@/lib/travel";

type SitemapEntry = Omit<MetadataRoute.Sitemap[number], "url">;

/**
 * 사이트의 페이지 하나. 정적 경로, 메타데이터, 사이트맵, 화면이 모두 이 목록에서 나온다(pages-ko.tsx, pages-en.tsx).
 * path는 두 언어 모두 "/en"을 뺀 경로다. sitemap이 없으면 사이트맵에서 빠진다.
 */
export type Page = { path: string; metadata: Metadata; sitemap?: SitemapEntry; body: () => ReactNode };

type RouteProps = { params: Promise<{ path?: string[] }> };

export function pageRoute(pages: Page[]) {
  const byPath = new Map(pages.map((page) => [page.path, page]));
  const find = async ({ params }: RouteProps) => byPath.get("/" + ((await params).path ?? []).join("/"));
  return {
    params: () => pages.map(({ path }) => ({ path: path.split("/").filter(Boolean) })),
    metadata: async (props: RouteProps) => (await find(props))?.metadata ?? {},
    render: async (props: RouteProps) => (await find(props) ?? notFound()).body(),
  };
}

type Listing = {
  locale?: Locale;
  title: string;
  description: string;
  /** 구조화 데이터의 이름과 설명. 비우면 title과 description을 쓴다. */
  name?: string;
  jsonDescription?: string;
  /** 마지막이 현재 페이지다. */
  crumbs: Crumb[];
  /** 구조화 데이터에 싣는 목록. items를 주면 그 장소들과 수정일을 쓴다. */
  entries?: Crumb[];
  items?: TravelItem[];
  noindex?: boolean;
  sitemap?: SitemapEntry;
  heading: ReactNode;
  /** 제목 아래 한두 줄. 목록을 첫 화면에서 밀어내지 않게 짧은 글만 둔다. */
  lead?: string;
  /** 목록 아래에 두는 긴 설명. lead도 없으면 description을 쓴다. */
  about?: string;
  mascot?: MascotName;
  banner?: boolean;
  share?: string;
  content: () => ReactNode;
};

/** 지역·테마·행사·모음처럼 소개글 아래에 목록이 이어지는 페이지. */
export function listing({ locale = "ko", title, description, name = title, jsonDescription = description, crumbs, items = [], entries, noindex, sitemap, heading, lead, about = lead ? undefined : description, mascot, banner, share, content }: Listing): Page {
  const { path } = crumbs[crumbs.length - 1];
  const modified = latestUpdate(items);
  const metadata = pageMetadata(title, description, path, undefined, locale);
  const image = mascot ? <Mascot name={mascot} locale={locale} /> : null;
  return {
    path,
    metadata: noindex ? { ...metadata, robots: NOINDEX } : metadata,
    sitemap: noindex ? undefined : { lastModified: modified, changeFrequency: "weekly", priority: 0.7, ...sitemap },
    body: () => (
      <div className="page-container listing-page">
        <JsonLd data={listingJsonLd({ name, description: jsonDescription || undefined, entries: entries ?? items.map((item) => ({ name: item.title, path: "/places/" + item.id })), crumbs, modified, locale })} />
        <Breadcrumbs crumbs={crumbs} locale={locale} />
        <header className={"page-intro" + (banner ? " is-banner" : "")}>
          {image}
          <div>
            <Heading level={1}>{heading}</Heading>
            {lead ? <Text as="p">{lead}</Text> : null}
          </div>
          {share ? <ShareButton title={share} /> : null}
        </header>
        {content()}
        {about ? <Text as="p" className="page-about">{about}</Text> : null}
      </div>
    ),
  };
}

export const Block = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => (
  <section id={id} className="content-section" aria-label={title}>
    <Heading level={2}>{title}</Heading>
    {children}
  </section>
);

type Fact = { label: string; value?: ReactNode; lang?: string };

/** 링크 문구로 "홈페이지"를 한 번 더 쓰지 않고, 어디로 가는지 알 수 있는 주소를 보여 준다. */
const Homepage = ({ url }: { url: string }) => <Link href={url} target="_blank" rel="noopener noreferrer" isExternalLink>{domainToUnicode(new URL(url).hostname).replace(/^www\./, "")}</Link>;

/** kind는 버튼의 종류. "nearby"만 같은 페이지 안으로 간다. ad면 광고 링크다. */
type Action = { kind: "route" | "call" | "homepage" | "nearby" | "stay"; label: string; href: string; icon: IconName; ad?: boolean };

function PlaceActions({ actions, share, label }: { actions: Action[]; share: ReactNode; label: string }) {
  return (
    <nav className="place-actions" aria-label={label}>
      {actions.map(({ kind, label: text, href, icon, ad }) => {
        const external = kind !== "nearby" && kind !== "call" ? { target: "_blank", rel: (ad ? "sponsored nofollow " : "") + "noopener noreferrer" } : {};
        return <a key={kind} className={"theme-pill" + (kind === "route" ? " route-link" : "")} data-kind={kind} href={href} {...external}><Icon name={icon} size={18} />{text}</a>;
      })}
      {share}
    </nav>
  );
}

type Place = {
  locale?: Locale;
  item: TravelItem;
  ended: boolean;
  indexed?: boolean;
  facts: Fact[];
  endedNote: ReactNode;
  offers: ReactNode;
  /** 누르면 바로 다음 일로 이어지는 버튼. 끝난 행사에는 없다. */
  actions?: Action[];
  relatedTitle: string;
  /** 근처·관련 장소를 고를 전체 목록과, 관련 장소로 볼 조건 */
  all: TravelItem[];
  isRelated: (item: TravelItem) => boolean;
  /** 화면 맨 위와 출처 아래에 언어별로 더하는 조각 */
  before?: ReactNode;
  after?: ReactNode;
};

/** 장소 상세 페이지. 끝난 행사는 404 대신 noindex로 두어 검색 결과에서 자연스럽게 빠지게 한다. */
export function placePage({ locale = "ko", item, ended, indexed = !ended, facts, endedNote, offers, actions = [], relatedTitle, all, isRelated, before, after }: Place): Page {
  const en = locale === "en";
  const path = "/places/" + item.id;
  const title = (ended ? (en ? "[Ended] " : "[종료] ") : "") + (en ? placeTitleEn : placeTitle)(item);
  const metadata = pageMetadata(title, (en ? placeDescriptionEn : placeDescription)(item), path, item.imageUrl, locale);
  const theme = getTheme(item.themeSlug);
  const period = en ? periodEn(item) : eventPeriod(item);
  const crumbs = placeCrumbs(item, locale);
  const phone = item.telephone?.match(/0\d{1,3}-\d{3,4}-\d{4}|1\d{3}-\d{4}/)?.[0];
  const homepage: Fact = { label: en ? "Website" : "홈페이지", value: item.homepageUrl && <Homepage url={item.homepageUrl} /> };
  const shown = [...facts, homepage].filter((fact) => fact.value);

  function body() {
    const nearby = getNearbyItems(item, all);
    // 같은 조건의 장소를 현재 장소 다음 순서부터 골라, 페이지마다 서로 다른 장소로 링크가 퍼지게 한다.
    const peers = all.filter(isRelated);
    const start = en ? 0 : peers.indexOf(item) + 1;
    const related = [...peers.slice(start), ...peers.slice(0, start)].filter(({ id }) => id !== item.id && !nearby.some((entry) => entry.item.id === id)).slice(0, 4);
    const buttons: Action[] = ended ? [] : [
      { kind: "route", icon: "route", ...directions(item, locale) },
      ...(phone ? [{ kind: "call", icon: "phone", label: en ? "Call" : "전화", href: "tel:" + phone } as const] : []),
      ...(item.homepageUrl ? [{ kind: "homepage", icon: "home", label: en ? "Website" : "홈페이지", href: item.homepageUrl } as const] : []),
      ...(nearby.length ? [{ kind: "nearby", icon: "pin", label: en ? "Nearby" : "근처 " + nearby.length + "곳", href: "#nearby" } as const] : []),
      ...actions,
    ];
    return (
      <div className="page-container detail-page">
        <JsonLd data={placeJsonLd(item, locale)} />
        {before}
        <Breadcrumbs crumbs={crumbs} locale={locale} />
        <article>
          <header className="detail-heading">
            <div className="detail-tags">
              {/* 지역은 바로 위 경로에 있으니, 경로에 없을 때만 태그로 보여 준다. */}
              {crumbs.length < 3 ? <span className="tag-region">{item.regionName}</span> : null}
              <span className="tag-theme">{en ? theme.en : theme.name}</span>
              {period ? <span>{period}</span> : null}
            </div>
            <Heading level={1}>{item.title}</Heading>
            <PlaceActions actions={buttons} label={en ? "Quick actions" : "바로 하기"} share={en ? null : <ShareButton title={item.title} text={period ? item.title + " (" + period + ")" : undefined} />} />
          </header>
          {ended ? <div className="planning-note" role="status">{en ? null : <Icon name="landmark" size={18} />}<Text as="p">{endedNote}</Text></div> : null}
          <PlacePhoto item={item} locale={locale} />
          {item.description ? <Text as="p" className="detail-description">{item.description}</Text> : null}
          {shown.length ? (
            <section className="place-facts" aria-labelledby="place-facts-title">
              <Heading level={2} id="place-facts-title">{en ? "Visitor information" : "방문 정보"}</Heading>
              <dl>{shown.map(({ label, value, lang }) => <div key={label}><dt>{label}</dt><dd lang={lang}>{value}</dd></div>)}</dl>
            </section>
          ) : null}
          {offers}
          <SourceNote item={item} locale={locale} />
          {after}
          {nearby.length ? <Block id="nearby" title={en ? "Near " + item.title : item.title + " 근처 가볼만한 곳"}><PlaceList items={nearby.map(({ item: place, km }) => ({ ...place, km }))} listId="nearby" hideRegion locale={locale} /></Block> : null}
          {related.length ? <Block title={relatedTitle}><PlaceList items={related} listId="related" hideRegion hideTheme={!en} locale={locale} /></Block> : null}
        </article>
      </div>
    );
  }

  return {
    path,
    metadata: indexed ? metadata : { ...metadata, robots: NOINDEX },
    sitemap: indexed ? { lastModified: parseDate(item.updatedAt), images: item.imageUrl ? [item.imageUrl] : undefined, changeFrequency: "monthly", priority: 0.5 } : undefined,
    body,
  };
}
