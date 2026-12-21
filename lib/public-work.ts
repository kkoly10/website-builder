const booking = { image: "/work-in-view/korent-dashboard.jpg", width: 1900, height: 1174 };
export const FLEIKO_COPILOT = {
  image: "/work-in-view/fleiko-copilot.jpg", width: 680, height: 1212, focus: [0.42, 0.75],
} as const;

// Home and service pages introduce the product. Work shows the particular task in detail.
export const PUBLIC_WORK = [
  {
    key: "korent", href: "https://korent.app", ...booking,
    screen: { ...booking, focus: [0.87, 0.56] }, example: "https://demo.korent.app",
    demos: ["korent-booking"],
    inside: { image: "/work-in-view/korent-hold.jpg", width: 810, height: 744, focus: [0.24, 0.5] },
  },
  {
    key: "couranr", href: "https://couranr-os.vercel.app",
    image: "/work-in-view/couranr-business.jpg", width: 1440, height: 1000,
    screen: { image: "/work-in-view/couranr-timeline.jpg", width: 1182, height: 569, focus: [0.84, 0.5] },
  },
  {
    key: "couranrmarket", href: "https://couranrmarket.com",
    image: "/work-in-view/couranr-market.jpg", width: 1440, height: 1000,
    screen: { image: "/work-in-view/market-variants.jpg", width: 1108, height: 605, focus: [0.72, 0.43] },
    demos: ["couranr-market-checkout"],
    inside: { image: "/work-in-view/market-returns.jpg", width: 750, height: 1272, focus: [0.34, 0.57] },
  },
  {
    key: "fleiko", href: "https://fleiko.com", caseStudy: "/work/fleiko",
    image: "/work-in-view/fleiko-dispatch.jpg", width: 1440, height: 810,
    screen: { image: "/work-in-view/fleiko-calculator.jpg", width: 976, height: 468, focus: [0.75, 0.5] },
    inside: FLEIKO_COPILOT,
    demos: ["fleiko-dispatch", "fleiko-maintenance"],
    example: "https://fleiko.com/tools/dispatcher-time-calculator",
  },
] as const;

type PublicWorkKey = (typeof PUBLIC_WORK)[number]["key"];
export type WorkDemos = Extract<(typeof PUBLIC_WORK)[number], { demos: readonly string[] }>["demos"];

export const WORK_BY_SERVICE: Partial<Record<string, PublicWorkKey>> = {
  websites: "couranr",
  saas: "korent",
  "custom-web-apps": "fleiko",
  "client-portals": "korent",
  systems: "fleiko",
  "ai-integration": "fleiko",
  ecommerce: "couranrmarket",
};
