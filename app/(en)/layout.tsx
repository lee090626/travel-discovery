import type { Viewport } from "next";
import type { ReactNode } from "react";
import { RootDocument } from "@/components/site";
import { rootMetadata } from "@/lib/seo";

export const metadata = rootMetadata("en");
export const viewport: Viewport = { themeColor: "#f4f8fc" };

export default function Layout({ children }: { children: ReactNode }) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
