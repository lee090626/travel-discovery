import type { Metadata, Viewport } from "next";
import { RootDocument } from "@/components/root-document";
import { DEFAULT_SHARE_IMAGE, getSiteOrigin, robotsMeta } from "@/lib/seo";

const siteOrigin = getSiteOrigin();
// Search Console / 네이버 서치어드바이저 소유 확인 코드. 빌드 환경변수로 넣는다.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const naverVerification = process.env.NAVER_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  title: {
    default: "Bbolbbol | Korea Travel Guide",
    template: "%s | Bbolbbol",
  },
  description: "Places to visit and festivals in Korea, from official Korea Tourism Organization data.",
  robots: robotsMeta(),
  openGraph: { siteName: "Bbolbbol", locale: "en_US", type: "website", images: [{ url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: "Bbolbbol" }] },
  twitter: { card: "summary_large_image", images: [DEFAULT_SHARE_IMAGE] },
  verification: {
    google: googleVerification || undefined,
    other: naverVerification ? { "naver-site-verification": naverVerification } : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f8fc",
  width: "device-width",
  initialScale: 1,
};

export default function EnglishLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
