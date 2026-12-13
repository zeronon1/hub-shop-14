"use client";

import Image, { type ImageProps } from "next/image";
import imageLoader from "@/lib/image-loader";

function usesPreparedFile(src: ImageProps["src"]) {
  if (typeof src !== "string") return false;
  if (src.startsWith("/")) return true;

  try {
    const { hostname, pathname } = new URL(src);
    return (
      hostname === "cdn.shopify.com" ||
      hostname.endsWith(".digitaloceanspaces.com") ||
      pathname.endsWith(".opt.webp")
    );
  } catch {
    return false;
  }
}

export default function AppImage(props: ImageProps) {
  if (props.unoptimized || !usesPreparedFile(props.src)) {
    return <Image {...props} />;
  }

  return <Image {...props} loader={imageLoader} />;
}
