import {
  generateMetaTags,
  generateSchemaScripts,
  type MetaOptions,
  type XAppOptions,
  type XAppPlatform,
  type XCardOptions,
  type XPlayerOptions,
} from "../dist/index.js";

const xPlayer: XPlayerOptions = {
  url: "https://example.com/player",
  width: 1280,
  height: 720,
};
const xAppPlatform: XAppPlatform = { id: "com.example.app" };
const xApp: XAppOptions = { googlePlay: xAppPlatform };
const xCard: XCardOptions = {
  twitterCard: "player",
  twitterPlayer: xPlayer,
};
void xApp;
void xCard;

const playerPage: MetaOptions = {
  title: "Typed package consumer",
  description: "Verifies emitted declarations",
  image: "https://example.com/video.jpg",
  url: "https://example.com/video",
  siteName: "Leaf SEO",
  type: "website",
  twitterCard: "player",
  twitterPlayer: {
    url: "https://example.com/player",
    width: 1280,
    height: 720,
  },
};

const profilePage: MetaOptions = {
  title: "Jane Doe - Developer",
  description: "Jane's profile",
  image: "https://example.com/jane.jpg",
  url: "https://example.com/jane",
  siteName: "Leaf SEO",
  type: "profile",
  name: "Jane Doe",
};

const innerPage: MetaOptions = {
  title: "Inner page",
  description: "Verifies current WebPage declarations",
  image: "https://example.com/page.jpg",
  imageWidth: 1200,
  imageHeight: 630,
  additionalImages: [
    { url: "https://example.com/page-square.jpg", width: 1200, height: 1200 },
  ],
  url: "https://example.com/page",
  siteUrl: "https://example.com/",
  siteName: "Leaf SEO",
  type: "webpage",
  alternates: [
    { hreflang: "en", href: "https://example.com/page" },
    { hreflang: "vi", href: "https://example.com/vi/trang" },
  ],
};

generateMetaTags(playerPage);
generateSchemaScripts(profilePage);
generateMetaTags(innerPage);
generateSchemaScripts(innerPage);
