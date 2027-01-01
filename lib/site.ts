/** Shared canonical site configuration for metadata, structured data, robots and sitemaps. */
const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const fallbackSiteUrl = "https://theanimepulse.vercel.app";

function getCanonicalOrigin(): string {
  try {
    return new URL(configuredSiteUrl || fallbackSiteUrl).origin;
  } catch {
    return fallbackSiteUrl;
  }
}

export const siteUrl = getCanonicalOrigin();
export const siteName = "The Movies Club";

export function absoluteUrl(path: string): string {
  return new URL(path.startsWith("/") ? path : `/${path}`, `${siteUrl}/`).toString();
}

export function cleanMetaDescription(value: string, maxLength = 160): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const shortened = normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, "").trim();
  return `${shortened || normalized.slice(0, maxLength - 1)}…`;
}

/** Prevent JSON-LD text from terminating its script element or breaking JSON parsing. */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Resolve catalog image paths to absolute URLs for metadata and JSON-LD. */
export function absoluteAssetUrl(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    return new URL(value, `${siteUrl}/`).toString();
  } catch {
    return undefined;
  }
}

