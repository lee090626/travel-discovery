import { BreadcrumbItem, Breadcrumbs as AstryxBreadcrumbs } from "@astryxdesign/core/Breadcrumbs";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import Image from "next/image";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { PlaceCard } from "@/components/place-card";
import { AffiliateOfferLink, ShowMore } from "@/components/widgets";
import { englishOffers, RENTAL_URL, STAY_URL } from "@/lib/affiliate";
import { dateEn, eventPeriod, formatDate, type Locale, localPath, periodEn } from "@/lib/format";
import { type Crumb, SITE } from "@/lib/seo";
import { getTheme, type Region, type TravelItem } from "@/lib/travel";

export function JsonLd({ data }: { data: object }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be raw script text; "<" is escaped so the data cannot close the tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** 현재 페이지 이름은 바로 아래 제목에 있으므로, 상위 경로만 보여 준다. */
export function Breadcrumbs({ crumbs, locale }: { crumbs: Crumb[]; locale: Locale }) {
  if (crumbs.length < 2) return null;
  return (
    <AstryxBreadcrumbs className="breadcrumbs" label={locale === "en" ? "Breadcrumb" : "상위 경로"}>
      {[{ name: SITE[locale].home, path: "/" }, ...crumbs.slice(0, -1)].map(({ name, path }) => <BreadcrumbItem key={path} href={localPath(path, locale)} isCurrent={false}>{name}</BreadcrumbItem>)}
    </AstryxBreadcrumbs>
  );
}

const MASCOT_ALT = { mascot: "뽈뽈이", "mascot-map": "지도를 펼친 뽈뽈이", "mascot-camera": "카메라를 든 뽈뽈이", "mascot-search": "돋보기를 든 뽈뽈이" };
export type MascotName = keyof typeof MASCOT_ALT;

export const Mascot = ({ name, locale = "ko" }: { name: MascotName; locale?: Locale }) => <img className="intro-mascot" src={"/images/" + name + ".webp"} alt={locale === "en" ? "" : MASCOT_ALT[name]} width={160} height={160} />;

export function Section({ title, titleHref, description, href, linkLabel, label, className = "", as: Tag = "section", children }: { as?: "section" | "nav"; title?: string; titleHref?: string; description?: string; href?: string; linkLabel?: string; label?: string; className?: string; children: ReactNode }) {
  return (
    <Tag className={("content-section " + className).trim()} aria-label={label}>
      {title ? (
        <div className="section-heading">
          <div>
            <Heading level={2}>{titleHref ? <Link href={titleHref}>{title}</Link> : title}</Heading>
            {description ? <Text as="p">{description}</Text> : null}
          </div>
          {href ? <Link className="text-link" href={href}>{linkLabel}<Icon name="arrow" size={17} /></Link> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}

export type CardData = { href: string; title: string; summary?: string; count: string };

/** 지역과 여행지 모음 카드. 모음은 summary가 있다. */
export function CardGrid({ cards }: { cards: CardData[] }) {
  return (
    <div className={"region-grid" + (cards[0]?.summary ? " collection-grid" : "")}>
      {cards.map(({ href, title, summary, count }) => (
        <Link key={href} className="region-card" href={href}>
          <span className="region-card-tint" aria-hidden="true" />
          <span className="region-card-copy">
            <strong>{title}</strong>
            {summary ? <span className="region-card-summary">{summary}</span> : null}
            <span>{count}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export const Pills = ({ links, children }: { links: { href: string; label: string; current?: boolean }[]; children?: ReactNode }) => (
  <div className="theme-pills">
    {children}
    {links.map(({ href, label, current }) => <Link key={href} className={"theme-pill" + (current ? " is-current" : "")} href={href} aria-current={current ? "page" : undefined}>{label}</Link>)}
  </div>
);

type ListProps = { items: (TravelItem & { km?: number })[]; listId?: string; hideRegion?: boolean; hideTheme?: boolean; locale?: Locale };

/** 페이지나 섹션 제목이 이미 지역·테마를 말하면 hideRegion·hideTheme로 카드마다 반복하지 않는다. km가 있으면 거리를 보여 준다. */
export function PlaceList({ items, listId, hideRegion, hideTheme, locale = "ko" }: ListProps) {
  const en = locale === "en";
  return (
    <ShowMore listId={listId} locale={locale}>
      {items.map((item) => {
        const theme = getTheme(item.themeSlug);
        const distance = item.km === undefined ? undefined : item.km < 1 ? Math.max(10, Math.round(item.km * 100) * 10) + "m" : item.km.toFixed(1) + "km";
        const meta = [hideRegion ? undefined : item.regionName, en ? periodEn(item) : eventPeriod(item), distance && (en ? distance + " away" : "직선거리 " + distance)];
        return <PlaceCard key={item.id} href={localPath("/places/" + item.id, locale)} title={item.title} themeName={hideTheme ? undefined : en ? theme.en : theme.name} icon={theme.icon} imageUrl={item.imageUrl} meta={meta} />;
      })}
    </ShowMore>
  );
}

export function PlacePhoto({ item, locale }: { item: TravelItem; locale: Locale }) {
  if (!item.imageUrl) return null;
  const en = locale === "en";
  // 첫 화면에서 가장 크게 보이는 요소라 늦게 불러오면 LCP가 밀린다.
  return (
    <>
      <section className="detail-photo" aria-label={item.title + (en ? " photos" : " 사진")}>
        <Image src={item.imageUrl} alt={en ? item.title : item.title + " 사진"} fill sizes="(max-width: 680px) 100vw, 1060px" preload fetchPriority="high" unoptimized />
      </section>
      <Text as="p" className="photo-credit">{(en ? "Photo: Korea Tourism Organization · " : "사진: 한국관광공사 · ") + licenseLabel(item, locale)}</Text>
    </>
  );
}

export const licenseLabel = ({ imageLicense }: TravelItem, locale: Locale = "ko") => (locale === "en" ? imageLicense?.replace("Type", "KOGL Type ") : imageLicense?.replace("Type", "공공누리 제") + "유형");

export function SourceNote({ item, locale }: { item: TravelItem; locale: Locale }) {
  const [source, updated, view] = locale === "en" ? ["Source", "Updated", "View source"] : ["정보 출처", "정보 수정일", "원문 확인"];
  const date = item.updatedAt?.slice(0, 8);
  return (
    <div className="source-note">
      <span>{source}</span>
      <strong>{item.sourceName}</strong>
      {date ? <span>{updated} <time dateTime={formatDate(date, "-")}>{locale === "en" ? dateEn(date) : formatDate(date)}</time></span> : null}
      <Link href={item.sourceUrl} target="_blank" rel="noreferrer" isExternalLink>{view} <Icon name="arrow" size={15} /></Link>
    </div>
  );
}

const AD = { target: "_blank", rel: "sponsored nofollow noopener noreferrer", isExternalLink: true } as const;

/** region이 없으면 전국 숙소로 보낸다. 지역별 숙소를 따로 보여 주는 화면은 stay를 끈다. */
export function AffiliateLinks({ region, stay = true }: { region?: Region; stay?: boolean }) {
  const links = [
    ...(stay ? [{ url: region?.stayUrl ?? STAY_URL, title: (region ? region.name + " " : "") + "숙소 찾기" }] : []),
    ...(region ? [region.tour] : []),
    { url: RENTAL_URL, title: "렌터카 찾기" },
  ];
  return (
    <aside className="affiliate-note" aria-labelledby="affiliate-title">
      <div className="affiliate-head">
        <img src="/images/mascot-icon.webp" alt="" width={44} height={44} />
        <Heading level={2} id="affiliate-title">뽈뽈이의 여행 준비</Heading>
      </div>
      {links.map(({ url, title }) => <Link key={url} href={url} {...AD}>{title} <Icon name="arrow" size={17} /></Link>)}
      <Text as="p">광고 · 이 링크는 제휴마케팅의 일환으로, 예약 시 사이트가 일정액의 수수료를 제공받습니다.</Text>
    </aside>
  );
}

export const RegionStayLinks = ({ regions }: { regions: Region[] }) => regions.length ? (
  <div className="theme-pills">
    <span className="stay-links-label">광고 · 숙소</span>
    {regions.map(({ slug, name, stayUrl }) => <Link key={slug} className="theme-pill" href={stayUrl} {...AD} aria-label={name + " 숙소 (광고, 새 탭에서 열림)"}>{name} 숙소</Link>)}
  </div>
) : null;

export function EnglishOffers(props: Parameters<typeof englishOffers>[0]) {
  const offers = englishOffers(props);
  if (!offers.length) return null;
  return (
    <aside className="affiliate-note" aria-labelledby="affiliate-title">
      <Heading level={2} id="affiliate-title" className="small-heading">Plan your visit</Heading>
      {offers.map((offer) => <AffiliateOfferLink key={offer.kind} offer={offer} />)}
      <Text as="p">Ad · We may earn a commission if you book through these links, at no extra cost to you.</Text>
    </aside>
  );
}
