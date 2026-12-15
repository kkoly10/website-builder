export const PUBLIC_WORK = [
  { key: "korent", href: "https://korent.app", image: "/work-in-view/korent-dashboard.jpg", width: 1440, height: 889 },
  { key: "couranr", href: "https://couranr.com", image: "/work-in-view/couranr-business.jpg", width: 1440, height: 1000 },
  { key: "couranrmarket", href: "https://couranrmarket.com", image: "/work-in-view/couranr-market.jpg", width: 1440, height: 1000 },
  { key: "fleiko", href: "https://fleiko.com", image: "/work-in-view/fleiko-dispatch.jpg", width: 1440, height: 810, caseStudy: "/work/fleiko" },
] as const;

type PublicWorkKey = (typeof PUBLIC_WORK)[number]["key"];

export const WORK_BY_SERVICE: Partial<Record<string, PublicWorkKey>> = {
  websites: "couranr",
  saas: "korent",
  "custom-web-apps": "fleiko",
  "client-portals": "korent",
  systems: "fleiko",
  "ai-integration": "couranrmarket",
  ecommerce: "couranrmarket",
};
