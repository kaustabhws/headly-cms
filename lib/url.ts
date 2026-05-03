function parseFirstHeaderValue(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const first = value.split(",")[0]?.trim();
  return first || null;
}

function normalizeHost(value: string): string {
  return value.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function getRequestBaseDomain(headersList: Headers): string {
  const forwardedHost = parseFirstHeaderValue(headersList.get("x-forwarded-host"));
  if (forwardedHost) {
    return normalizeHost(forwardedHost);
  }

  const host = parseFirstHeaderValue(headersList.get("host"));
  if (host) {
    return normalizeHost(host);
  }

  const fallback =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "localhost:3000";

  try {
    return new URL(fallback).host;
  } catch {
    return normalizeHost(fallback);
  }
}

export function getRequestBaseUrl(headersList: Headers): string {
  const domain = getRequestBaseDomain(headersList);
  const forwardedProto = parseFirstHeaderValue(
    headersList.get("x-forwarded-proto"),
  );

  const protocol =
    forwardedProto ??
    (domain.includes("localhost") || domain.startsWith("127.") ? "http" : "https");

  return `${protocol}://${domain}`;
}
