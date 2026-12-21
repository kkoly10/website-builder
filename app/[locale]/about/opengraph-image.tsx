import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/seo/ogImage";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "About — CrecyStudio";

export default async function OgImage() {
  return renderOgImage({
    eyebrow: "About",
    headline: "The studio behind the work.",
    tagline: "Websites and custom software from Stafford, Virginia.",
  });
}
