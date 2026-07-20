import { useEffect } from "react";

const SITE_NAME = "Dalbo iyo Faa'iido";
const SITE_DESC =
  "Order products from Alibaba, AliExpress, SHEIN, Amazon and other international websites. We handle sourcing, purchasing, shipping and delivery to Somaliland.";
const SITE_IMAGE = "https://dalboiyofaido.com/dalbo-logo.png";

interface PageMetaOptions {
  title?: string;
  description?: string;
  image?: string;
  /** canonical URL path (e.g. "/gallery/product-slug") */
  path?: string;
}

function setMeta(name: string, content: string, prop = false) {
  const attr = prop ? "property" : "name";
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Update document.title and key Open Graph / Twitter meta tags dynamically.
 * Falls back gracefully to site-wide defaults when values are omitted.
 */
export function usePageMeta({ title, description, image, path }: PageMetaOptions = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} — ${SITE_NAME}` : `${SITE_NAME} | Global Sourcing & Shipping to Somaliland`;
    const desc = description ?? SITE_DESC;
    const img = image ?? SITE_IMAGE;
    const url = path
      ? `https://dalboiyofaido.com${path}`
      : "https://dalboiyofaido.com/";

    document.title = fullTitle;

    setMeta("description", desc);

    setMeta("og:title", fullTitle, true);
    setMeta("og:description", desc, true);
    setMeta("og:image", img, true);
    setMeta("og:url", url, true);

    setMeta("twitter:title", fullTitle);
    setMeta("twitter:description", desc);
    setMeta("twitter:image", img);

    return () => {
      // Restore site defaults on unmount
      document.title = `${SITE_NAME} | Global Sourcing & Shipping to Somaliland`;
      setMeta("description", SITE_DESC);
      setMeta("og:title", `${SITE_NAME} | Global Sourcing & Shipping to Somaliland`, true);
      setMeta("og:description", SITE_DESC, true);
      setMeta("og:image", SITE_IMAGE, true);
    };
  }, [title, description, image, path]);
}
