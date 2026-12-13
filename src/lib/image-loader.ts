const LOCAL_WIDTHS = [640, 1080, 1920] as const;

function preparedWidth(width: number) {
  for (const candidate of LOCAL_WIDTHS) {
    if (width <= candidate) return candidate;
  }
  return LOCAL_WIDTHS[LOCAL_WIDTHS.length - 1];
}

function localVariant(src: string, width: number) {
  const hashIndex = src.indexOf("#");
  const beforeHash = hashIndex === -1 ? src : src.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : src.slice(hashIndex);
  const queryIndex = beforeHash.indexOf("?");
  const path = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : beforeHash.slice(queryIndex);

  if (/\.(gif|svg)$/i.test(path)) return src;
  if (/-(640|1080|1920)\.webp$/i.test(path)) return src;
  if (!/\.(png|jpe?g|webp)$/i.test(path)) return src;

  return `${path.replace(/\.(png|jpe?g|webp)$/i, `-${width}.webp`)}${query}${hash}`;
}

function spacesVariant(url: URL, width: number) {
  if (url.pathname.endsWith(".opt.webp")) {
    url.pathname = url.pathname.replace(/\.opt\.webp$/i, `.opt-${width}.webp`);
    return url.toString();
  }

  if (/\.opt-\d+\.webp$/i.test(url.pathname) || /\.(gif|svg)$/i.test(url.pathname)) {
    return url.toString();
  }

  url.pathname = url.pathname.replace(/\.[^./]+$/, `.opt-${width}.webp`);
  return url.toString();
}

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("/")) {
    return localVariant(src, preparedWidth(width));
  }

  try {
    const url = new URL(src);
    if (url.hostname === "cdn.shopify.com") {
      url.searchParams.set("width", String(width));
      return url.toString();
    }
    if (url.hostname.endsWith(".digitaloceanspaces.com")) {
      return spacesVariant(url, preparedWidth(width));
    }
  } catch {
    return src;
  }

  return src;
}
