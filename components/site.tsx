import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { LanguageSwitch, Providers, ScrollKeeper } from "@/components/site-client";
import { type Locale, localPath } from "@/lib/format";
import { SITE } from "@/lib/seo";
import "@/app/globals.css";

// 글꼴 CSS는 다른 서버에서 오므로, <link>나 @import로 두면 그 응답이 올 때까지 화면이 비어 있다.
// 스크립트로 붙인 스타일시트는 렌더링을 막지 않아, 기본 글꼴로 먼저 그린 뒤 바뀐다.
const FONTS = [
  "https://fonts.googleapis.com/css2?family=Jua&display=swap",
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
];
const LOAD_FONTS = FONTS.map((href) => `document.head.appendChild(Object.assign(document.createElement("link"),{rel:"stylesheet",href:${JSON.stringify(href)}}));`).join("");

type NavItem = [path: string, label: string, icon: IconName];
const TEXT: Record<Locale, { home: string; menu: string; bottomMenu: string; nav: NavItem[]; notes: string[] }> = {
  ko: {
    home: "뽈뽈 홈", menu: "주 메뉴", bottomMenu: "하단 메뉴",
    nav: [["/", "홈", "home"], ["/regions", "지역", "pin"], ["/themes", "테마", "compass"], ["/events", "축제", "calendar"], ["/search", "검색", "search"]],
    notes: ["운영 시간과 일정은 바뀔 수 있으니 출발 전에 공식 안내를 확인해 주세요.", "관광 정보: 한국관광공사 TourAPI"],
  },
  en: {
    home: "Bbolbbol home", menu: "Main menu", bottomMenu: "Bottom menu",
    nav: [["/", "Home", "home"], ["/regions", "Regions", "pin"], ["/events", "Festivals", "calendar"]],
    notes: ["Hours and dates can change. Check the official website before you go.", "Tourism data: Korea Tourism Organization TourAPI", "Affiliate disclosure: booking links marked “Ad” may earn us a commission at no extra cost to you."],
  },
};

/** <html lang>이 언어마다 달라야 해서 루트 레이아웃이 (ko)와 (en)으로 나뉜다. 공통 껍데기는 여기 하나다. */
export function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  const { home, menu, bottomMenu, nav, notes } = TEXT[locale];
  return (
    <html lang={locale} data-theme="light" data-astryx-theme="neutral">
      {/* biome-ignore lint/style/noHeadElement: App Router의 루트 레이아웃이 쓰는 문서 껍데기다. */}
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 위 상수 주소로만 만든 고정 스크립트다. */}
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>{FONTS.map((href) => <link key={href} rel="stylesheet" href={href} />)}</noscript>
      </head>
      <body>
        <Providers locale={locale}>
          <header className="site-header">
            <Link className="brand" href={localPath("/", locale)} aria-label={home}>
              <img className="brand-mascot" src="/images/mascot-icon.webp" alt="" width={36} height={36} /><span>{SITE[locale].name}</span>
            </Link>
            <div className="header-actions">
              <nav className="desktop-nav" aria-label={menu}>{nav.slice(1).map(([path, label]) => <Link key={path} href={localPath(path, locale)}>{label}</Link>)}</nav>
              <LanguageSwitch to={locale === "en" ? "ko" : "en"} />
            </div>
          </header>
          <main>{children}</main>
          <footer className="site-footer">
            {/* 메뉴에 없는 페이지만 둔다. */}
            {locale === "ko" ? <Link href="/collections">여행지 모음</Link> : null}
            <div>{notes.map((note) => <Text as="p" key={note}>{note}</Text>)}</div>
          </footer>
          <nav className="mobile-nav" aria-label={bottomMenu}>{nav.map(([path, label, icon]) => <Link key={path} href={localPath(path, locale)}><Icon name={icon} /><span>{label}</span></Link>)}</nav>
          <ScrollKeeper />
        </Providers>
      </body>
    </html>
  );
}
