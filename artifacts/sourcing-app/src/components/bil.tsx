/**
 * <Bil> — Bilingual label component (Somali + English)
 *
 * Usage:
 *   <Bil k="nav.myOrders" />
 *   <Bil so="Guddi" en="Dashboard" />
 *   <Bil k="nav.myOrders" size="sm" />
 *
 * Visual format (per spec):
 *   Somali text   ← prominent
 *   English       ← smaller, lighter, underneath
 */

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface BilProps {
  /** Translation key — looked up from i18n */
  k?: string;
  /** Direct Somali string (when key not used) */
  so?: string;
  /** Direct English string (when key not used) */
  en?: string;
  /** Size variant — controls Somali text size */
  size?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl";
  /** Extra classes on the wrapper */
  className?: string;
  /** If true, render inline (span) instead of div */
  inline?: boolean;
}

const sizeMap: Record<NonNullable<BilProps["size"]>, { so: string; en: string }> = {
  xs:   { so: "text-xs  font-medium",            en: "text-[10px] text-muted-foreground/80" },
  sm:   { so: "text-sm  font-medium",            en: "text-[11px] text-muted-foreground"    },
  base: { so: "text-sm  font-semibold",          en: "text-xs    text-muted-foreground"     },
  lg:   { so: "text-base font-semibold",         en: "text-xs    text-muted-foreground"     },
  xl:   { so: "text-lg  font-bold",              en: "text-xs    text-muted-foreground"     },
  "2xl":{ so: "text-xl  font-bold tracking-tight", en: "text-sm  text-muted-foreground"    },
};

export function Bil({ k, so: soText, en: enText, size = "base", className, inline }: BilProps) {
  const texts = k ? t(k) : { so: soText ?? "", en: enText ?? "" };
  const sz = sizeMap[size];
  const Wrapper = inline ? "span" : "span";

  return (
    <Wrapper className={cn("flex flex-col leading-tight", className)}>
      <span className={sz.so}>{texts.so}</span>
      <span className={sz.en}>{texts.en}</span>
    </Wrapper>
  );
}

/** Shorthand for just the Somali text as a plain string (for attributes) */
export { t };
