"use client";

import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { LinkProvider } from "@astryxdesign/core/Link";
import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import type { ReactNode } from "react";
import { IntentLink } from "@/components/intent-link";
import type { Locale } from "@/lib/en-labels";

// Astryx 컴포넌트가 화면 읽기 프로그램에 들려주는 문구("새 탭에서 열림" 등)를 한국어로 맞춘다. 영어는 Astryx 기본값이다.
export function AstryxProviders({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <InternationalizationProvider locale={locale === "en" ? "en" : "ko-KR"} messages={{ "ko-KR": koKR }}>
      <Theme theme={neutralTheme} mode="light">
        <LinkProvider component={IntentLink}>{children}</LinkProvider>
      </Theme>
    </InternationalizationProvider>
  );
}
