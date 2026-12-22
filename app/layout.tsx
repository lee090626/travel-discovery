import type { Metadata, Viewport } from "next";
import { AstryxProviders } from "@/components/astryx-providers";
import { ScrollKeeper } from "@/components/scroll-keeper";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { DEFAULT_SHARE_IMAGE, getSiteOrigin, robotsMeta } from "@/lib/seo";
import "./globals.css";

const siteOrigin = getSiteOrigin();
// Search Console / 네이버 서치어드바이저 소유 확인 코드. 빌드 환경변수로 넣는다.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const naverVerification = process.env.NAVER_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  title: {
    default: "뽈뽈 | 국내 여행지 탐색",
    template: "%s | 뽈뽈",
  },
  description: "지역과 테마로 국내 여행지와 행사를 가볍게 둘러보세요.",
  robots: robotsMeta(),
  openGraph: { siteName: "뽈뽈", locale: "ko_KR", type: "website", images: [{ url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: "뽈뽈" }] },
  twitter: { card: "summary_large_image", images: [DEFAULT_SHARE_IMAGE] },
  verification: {
    google: googleVerification || undefined,
    other: naverVerification ? { "naver-site-verification": naverVerification } : undefined,
  },
};

// 글꼴 CSS는 다른 서버에서 오므로, <link>나 @import로 두면 그 응답이 올 때까지 화면이 비어 있다.
// 스크립트로 붙인 스타일시트는 렌더링을 막지 않아, 기본 글꼴로 먼저 그린 뒤 바뀐다.
const FONT_STYLESHEETS = [
  "https://fonts.googleapis.com/css2?family=Jua&display=swap",
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
];
const LOAD_FONTS = FONT_STYLESHEETS.map((href) => `document.head.appendChild(Object.assign(document.createElement("link"),{rel:"stylesheet",href:${JSON.stringify(href)}}));`).join("");

export const viewport: Viewport = {
  themeColor: "#f4f8fc",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" data-theme="light" data-astryx-theme="neutral">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: 위 상수 주소로만 만든 고정 스크립트다. */}
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>{FONT_STYLESHEETS.map((href) => <link key={href} rel="stylesheet" href={href} />)}</noscript>
      </head>
      <body>
        <AstryxProviders>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <ScrollKeeper />
        </AstryxProviders>
      </body>
    </html>
  );
}
