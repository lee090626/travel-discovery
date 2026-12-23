import type { ReactNode } from "react";
import { AstryxProviders } from "@/components/astryx-providers";
import { ScrollKeeper } from "@/components/scroll-keeper";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import type { Locale } from "@/lib/en-labels";
import "@/app/globals.css";

// 글꼴 CSS는 다른 서버에서 오므로, <link>나 @import로 두면 그 응답이 올 때까지 화면이 비어 있다.
// 스크립트로 붙인 스타일시트는 렌더링을 막지 않아, 기본 글꼴로 먼저 그린 뒤 바뀐다.
const FONT_STYLESHEETS = [
  "https://fonts.googleapis.com/css2?family=Jua&display=swap",
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
];
const LOAD_FONTS = FONT_STYLESHEETS.map((href) => `document.head.appendChild(Object.assign(document.createElement("link"),{rel:"stylesheet",href:${JSON.stringify(href)}}));`).join("");

// <html lang>이 언어마다 달라야 해서 루트 레이아웃이 (ko)와 (en)으로 나뉜다. 공통 껍데기는 여기 하나다.
export function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale} data-theme="light" data-astryx-theme="neutral">
      {/* biome-ignore lint/style/noHeadElement: App Router의 루트 레이아웃이 쓰는 문서 껍데기다. */}
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 위 상수 주소로만 만든 고정 스크립트다. */}
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>{FONT_STYLESHEETS.map((href) => <link key={href} rel="stylesheet" href={href} />)}</noscript>
      </head>
      <body>
        <AstryxProviders locale={locale}>
          <SiteHeader locale={locale} />
          <main>{children}</main>
          <SiteFooter locale={locale} />
          <ScrollKeeper />
        </AstryxProviders>
      </body>
    </html>
  );
}
