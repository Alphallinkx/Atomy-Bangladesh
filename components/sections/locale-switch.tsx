"use client";

import { Flag, UkFlag } from "@/components/ui/flag";
import type { Locale } from "@/i18n/routing";

export function LocaleSwitch({
  locale,
  path,
}: {
  locale: Locale;
  path: string;
}) {
  return (
    <div className="locale-switch" role="group" aria-label="Language / ভাষা">
      {(["en", "bn"] as const).map((item) => (
        <a
          key={item}
          href={`/${item}${path}`}
          hrefLang={item}
          lang={item}
          aria-label={item === "en" ? "English" : "বাংলা"}
          aria-current={locale === item ? "page" : undefined}
          onClick={(event) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.currentTarget.href = `/${item}${path}${window.location.search}${window.location.hash}`;
            document.cookie = `NEXT_LOCALE=${item}; Path=/; SameSite=Lax; Max-Age=31536000${location.protocol === "https:" ? "; Secure" : ""}`;
          }}
        >
          {item === "en" ? <UkFlag /> : <Flag />}
          <span>{item === "en" ? "EN" : "বাং"}</span>
        </a>
      ))}
    </div>
  );
}
