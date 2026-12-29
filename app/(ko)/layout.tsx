import type { Viewport } from "next";
import type { ReactNode } from "react";
import { RootDocument } from "@/components/site";
import { rootMetadata } from "@/lib/seo";

export const metadata = rootMetadata("ko");
export const viewport: Viewport = { themeColor: "#f4f8fc" };

export default function Layout({ children }: { children: ReactNode }) {
  return <RootDocument locale="ko">{children}</RootDocument>;
}
