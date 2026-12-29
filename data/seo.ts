/** The SEO settings used until they are changed in /admin/seo, and the words of the "page not found" page. */
export const seoDefaults = {
  /** The "Open the site to Google" switch. While off, only the home page (and pages set to "Show") are indexed. */
  siteOpen: false,
  /** Titles of pages without their own SEO title; %s is the page's name. */
  titleTemplate: "%s | Kerala Paints",
  defaultDescription: "",
  /** The picture in shared links when a page has none of its own. */
  shareImage: "/stills/14.webp",
  twitterSite: "",
  ga4Id: "",
  googleVerification: "",
  bingVerification: "",
  facebookVerification: "mqdni9o4b5pw9wx3iwc34istam4ce0",
  orgName: "Kerala Paints",
  orgLogo: "/images/brand/kerala-paints.png",
  orgPhone: "",
  orgEmail: "",
  orgStreet: "",
  orgCity: "",
  orgPostcode: "",
  /** Social profile addresses, one per line. */
  orgProfiles: "",
  /** The whole robots.txt; empty uses `defaultRobots`. */
  robotsTxt: "",
};

export const defaultRobots = "User-agent: *\nDisallow: /admin\nDisallow: /api/";

export const notFoundCopy = {
  title: "Page not found",
  eyebrow: "404",
  heading: "This wall is still blank",
  body: "The page you are looking for has moved or no longer exists. Try one of these instead.",
  links: [
    { label: "Home", href: "/" },
    { label: "All products", href: "/products" },
    { label: "Colour palette", href: "/colours" },
    { label: "Find an outlet", href: "/outlets" },
  ],
} as const;