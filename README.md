# 🌿 Leaf SEO

Framework-agnostic TypeScript SEO utilities for meta tags, Open Graph, X Cards, and JSON-LD structured data.

![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)
![Bun](https://img.shields.io/badge/Bun-latest-black.svg)

> 📖 [Tiếng Việt](README.vi.md) | English

## ✨ Features

- Framework-agnostic, zero runtime dependencies, and fully typed with TypeScript
- Canonical, robots, favicon, theme color, locale, and `hreflang` link metadata
- Open Graph metadata with multiple images, alt text, dimensions, and MIME types
- X Cards using the established `twitter:*` metadata namespace retained by X
- JSON-LD for `WebSite`, `WebPage`, `Product`, `Article`, `BlogPosting`,
  `NewsArticle`, `ProfilePage`, and `BreadcrumbList`
- Google Merchant fields for GTIN, availability, condition, shipping, and returns
- Runtime validation, strict URL validation, safe JSON-LD serialization, and HTML escaping
- Reusable base configuration through `extendMetaOptions`

## ✅ Requirements

- Node.js 18 or newer, or Bun
- ESM (`import`) consumers
- Absolute public HTTP(S) URLs when strict mode is enabled

## 📦 Installation

```bash
npm install leaf-seo
```

or

```bash
bun add leaf-seo
```

## 🚀 Quick Start

### Basic Usage

```typescript
import {
  generateMetaTags,
  generateSchemaScripts,
  renderHead,
  type MetaOptions,
} from "leaf-seo";

const options: MetaOptions = {
  title: "My Awesome Page",
  description: "This is a description of my awesome page",
  image: "https://example.com/image.jpg",
  imageAlt: "A preview of my awesome page",
  url: "https://example.com/page",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "My Website",
};

const metaTags = generateMetaTags(options);
const schemaScripts = generateSchemaScripts(options);
const html = renderHead(metaTags, schemaScripts, options.title);
```

## 📖 Documentation

### generateMetaTags

Generates an array of meta tags including:
- Basic meta tags (charset, viewport, description, keywords, robots)
- Open Graph tags
- X Card tags (`twitter:*` metadata namespace)
- Link tags (canonical, hreflang alternates, favicon, apple-touch-icon)

```typescript
function generateMetaTags(
  options: MetaOptions,
  config?: {
    strict?: boolean;
    customTags?: MetaTag[];
  },
): MetaTag[];
```

`strict` validates page, image, site, and alternate URLs as absolute HTTP(S)
URLs. Breadcrumb URLs are validated by `generateSchemaScripts`. `customTags`
appends validated metadata after the generated tags, which allows intentional
overrides by consumers that process later tags last.

```typescript
import { generateMetaTags, type MetaOptions } from "leaf-seo";

const options: MetaOptions = {
  title: "Page Title",
  description: "Page description",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com/page",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "My Site",
  keywords: ["keyword1", "keyword2"],
  locale: "vi_VN",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  themeColor: "#ffffff",
  validateLength: true, // Warn if title/description too long
};

const tags = generateMetaTags(options);
```

For reliable social previews and Google image selection, describe the primary
image and provide additional high-resolution aspect ratios when available:

```typescript
const richImages: MetaOptions = {
  ...options,
  imageWidth: 1200,
  imageHeight: 675,
  imageType: "image/jpeg",
  additionalImages: [
    {
      url: "https://example.com/image-1x1.webp",
      alt: "Square preview",
      width: 1200,
      height: 1200,
      type: "image/webp",
    },
  ],
  alternateLocales: ["en_US"],
  alternates: [
    { hreflang: "vi", href: "https://example.com/vi/page" },
    { hreflang: "en", href: "https://example.com/en/page" },
    { hreflang: "x-default", href: "https://example.com/page" },
  ],
};
```

`keywords` is kept for compatibility with non-Google consumers. Google Search ignores the meta keywords tag for indexing and ranking.

`generateMetaTags` does not create a non-standard `<meta name="title">` tag.
Pass the page title to `renderHead`, which emits the canonical `<title>` element.

### Validation & Strict Mode

Both `generateMetaTags` and `generateSchemaScripts` always reject missing or invalid required fields. Enable strict mode to additionally enforce absolute HTTP(S) URLs and Google-compatible homepage/site URL semantics:

```typescript
import { generateMetaTags, SEOValidationError } from "leaf-seo";

try {
  const tags = generateMetaTags(options, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError) {
    console.error("Validation failed:", error.message);
  }
}
```

**Always validated:**

- Required fields (title, description, image, url, siteName)
- Product fields, finite numeric values, currency, and review ratings
- Article fields and real ISO 8601 calendar dates
- Profile person name and optional social URLs
- Image metadata, alternate locales, and hreflang entries
- Advanced X Card configuration
- Breadcrumb shape, at least two entries, and consecutive 1-based positions

**Strict mode additionally validates:**

- Page, image, site, alternate, and breadcrumb URLs
- `website` URLs are domain/subdomain roots; inner pages use `webpage`

`validateLength` only emits advisory warnings because search engines do not use fixed character limits for titles and descriptions.

### Custom Meta Tags

Add custom meta tags to the generated tags:

```typescript
const customTags = [
  { name: "custom-meta", content: "custom-value" },
  { property: "custom:property", content: "custom-property-value" },
];

const tags = generateMetaTags(options, { customTags });
```

### Advanced X Cards

X keeps the established `twitter:*` HTML metadata namespace after the brand
change. The public option names therefore remain `twitterCard`, `twitterSite`,
`twitterCreator`, `twitterPlayer`, and `twitterApp`; do not emit `x:*` tags.
New TypeScript code can use `XCardOptions`, `XPlayerOptions`, `XAppOptions`, and
`XAppPlatform`. Their former `Twitter*` type names remain as deprecated aliases
for backwards compatibility.

Player and App Cards use dedicated, type-safe configuration. A Player Card requires
an HTTPS player URL and positive integer dimensions:

```typescript
const playerOptions: MetaOptions = {
  ...options,
  twitterCard: "player",
  twitterPlayer: {
    url: "https://example.com/embed/video",
    width: 1280,
    height: 720,
    stream: "https://example.com/video.mp4", // optional
  },
};
```

An App Card requires at least one platform identifier:

```typescript
const appOptions: MetaOptions = {
  ...options,
  twitterCard: "app",
  twitterApp: {
    iphone: { id: "123456789", name: "My App", url: "myapp://home" },
    googlePlay: { id: "com.example.myapp", name: "My App" },
  },
};
```

### generateSchemaScripts

Generates JSON-LD structured data scripts for:
- BreadcrumbList (optional)
- Product schema
- Article schema
- WebSite schema (homepage only)
- WebPage schema (inner pages)
- Profile schema

```typescript
function generateSchemaScripts(
  options: MetaOptions,
  breadcrumbItems?: BreadcrumbItem[],
  config?: {
    strict?: boolean;
    searchUrlTemplate?: string;
  },
): SchemaScript[];
```

When breadcrumbs are supplied, the first returned script is the
`BreadcrumbList`; the page/entity schema follows it. Without breadcrumbs, the
array contains only the main schema.

```typescript
import {
  generateSchemaScripts,
  SEOValidationError,
  SEOSchemaError,
  type MetaOptions,
  type BreadcrumbItem,
} from "leaf-seo";

const options: MetaOptions = {
  // ... meta options
  type: "product",
};

const breadcrumbItems: BreadcrumbItem[] = [
  { position: 1, name: "Home", id: "https://example.com/" },
  { position: 2, name: "Products", id: "https://example.com/products" },
  { position: 3, name: "Product Name" }, // The final URL may be omitted
];

const schemas = generateSchemaScripts(options, breadcrumbItems);
```

**With strict validation:**

```typescript
try {
  const schemas = generateSchemaScripts(options, breadcrumbItems, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError || error instanceof SEOSchemaError) {
    console.error("Schema validation failed:", error.message);
  }
}
```

`SearchAction` is no longer generated by default because Google removed the Sitelinks Search Box feature in November 2024. If another consumer needs it, opt in with an explicit URL template:

```typescript
const schemas = generateSchemaScripts(options, breadcrumbItems, {
  searchUrlTemplate: "https://example.com/search?q={search_term_string}",
});
```

`searchUrlTemplate` is accepted only for `type: "website"` and must contain the
exact `{search_term_string}` placeholder.

### renderHead

Renders meta tags and schema scripts as HTML string.

```typescript
function renderHead(
  metaTags: MetaTag[],
  schemaScripts: SchemaScript[],
  title: string,
  config?: { escapeHtml?: boolean },
): string;
```

**HTML attributes, titles, and JSON-LD script content are automatically escaped to prevent XSS attacks:**

```typescript
import { renderHead } from "leaf-seo";

const html = renderHead(metaTags, schemaScripts, "Page Title");
// All HTML entities in content are escaped: < becomes &lt;, & becomes &amp;, etc.
```

**Disable HTML escaping (use with caution):**

```typescript
// Only disable if you trust the content source
const html = renderHead(metaTags, schemaScripts, "Page Title", {
  escapeHtml: false,
});
```

## 🎯 Use Cases

### 1. Homepage

```typescript
const websiteOptions: MetaOptions = {
  title: "Welcome to My Website",
  description: "The best website ever",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com",
  type: "website",
  siteName: "My Website",
  siteAlternateNames: ["MyWeb", "example.com"],
  locale: "en_US",
  validateLength: true,
};

const metaTags = generateMetaTags(websiteOptions);
const schemas = generateSchemaScripts(websiteOptions);
```

Use `webpage` for every non-homepage generic page:

```typescript
const pageOptions: MetaOptions = {
  title: "About us",
  description: "About My Website",
  image: "https://example.com/about.jpg",
  url: "https://example.com/about",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "My Website",
};
```

### 2. Product Page

```typescript
const productOptions: MetaOptions = {
  title: "Samsung Galaxy S24 Ultra",
  description: "Buy Samsung Galaxy S24 Ultra - Official, cheap price",
  image: "https://example.com/product.jpg",
  url: "https://example.com/products/s24-ultra",
  type: "product",
  siteName: "My Shop",
  // Product-specific fields
  price: 22590000,
  currency: "VND",
  availability: "InStock",
  condition: "NewCondition",
  brand: "Samsung",
  sku: "samsung-galaxy-s24-ultra",
  gtin: "00012345600012",
  priceValidUntil: "2027-12-31",
  shippingDetails: [
    {
      country: "VN",
      rate: 0,
      handlingTime: { minDays: 0, maxDays: 1 },
      transitTime: { minDays: 1, maxDays: 3 },
    },
  ],
  merchantReturnPolicy: {
    applicableCountry: "VN",
    returnPolicyCategory: "MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 30,
    returnMethod: ["ReturnByMail", "ReturnInStore"],
    returnFees: "FreeReturn",
  },
  reviews: [
    { author: "John Doe", rating: 5 },
    { author: "Jane Smith", rating: 4 },
  ],
  aggregateRating: { ratingValue: 4.5, reviewCount: 10 },
};

const metaTags = generateMetaTags(productOptions);
const schemas = generateSchemaScripts(productOptions);
```

### 3. Article/Blog Post

```typescript
const articleOptions: MetaOptions = {
  title: "How to Use Leaf SEO",
  description: "A comprehensive guide to using Leaf SEO package",
  image: "https://example.com/article.jpg",
  url: "https://example.com/articles/leaf-seo-guide",
  type: "article",
  siteName: "My Blog",
  // Article-specific fields
  author: "John Doe",
  publishedDate: "2025-01-15T10:00:00Z",
  modifiedDate: "2025-01-16T15:30:00Z",
  articleType: "BlogPosting",
  publisherLogo: "https://example.com/logo.png",
  articleSection: "Development",
  articleTags: ["SEO", "TypeScript"],
};

const metaTags = generateMetaTags(articleOptions);
const schemas = generateSchemaScripts(articleOptions);
```

### 4. Profile Page

```typescript
const profileOptions: MetaOptions = {
  title: "John Doe - Developer",
  description: "Full-stack developer and open source contributor",
  image: "https://example.com/profile.jpg",
  url: "https://example.com/profile/john-doe",
  type: "profile",
  siteName: "My Website",
  name: "John Doe",
  firstName: "John",
  lastName: "Doe",
  username: "johndoe",
  jobTitle: "Developer",
  sameAs: ["https://github.com/johndoe"],
  identifier: "person-john-doe",
  dateCreated: "2024-01-01",
  dateModified: "2026-09-04",
};

const metaTags = generateMetaTags(profileOptions);
const schemas = generateSchemaScripts(profileOptions);
```

## 🛡️ Error Handling

### Error Classes

The package exports custom error classes for better error handling:

```typescript
import {
  SEOValidationError,
  SEOSchemaError,
} from "leaf-seo";

try {
  const tags = generateMetaTags(invalidOptions, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError) {
    // Handle validation errors
    console.error("Validation error:", error.message);
  } else if (error instanceof SEOSchemaError) {
    // Handle schema errors
    console.error("Schema error:", error.message);
  }
}
```

### Type Guards

Type-safe checks for option types:

```typescript
import { isProductOptions, isArticleOptions, isProfileOptions } from "leaf-seo";

if (isProductOptions(options)) {
  // TypeScript knows options has price, brand, etc.
  console.log(options.price, options.brand);
}

if (isArticleOptions(options)) {
  // TypeScript knows options has author, publishedDate
  console.log(options.author, options.publishedDate);
}

if (isProfileOptions(options)) {
  // TypeScript knows options has the distinct person's name
  console.log(options.name, options.sameAs);
}
```

## 🔧 Type Definitions

### Shared Types

```typescript
type ImageMetadata = {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  type?: string; // image/jpeg, image/png, image/webp, ...
};

type AlternateLink = {
  hreflang: string; // BCP 47 language tag or x-default
  href: string;
};

type BreadcrumbItem = {
  position: number; // Consecutive and starts at 1
  name: string;
  id?: string; // Required except on the final item
};

type MetaTag =
  | { name: string; content: string }
  | { property: string; content: string }
  | { charset: string }
  | { httpEquiv: string; content: string }
  | { rel: string; href: string; hreflang?: string };

type SchemaScript = {
  type: "application/ld+json";
  content: string;
};
```

### X Card Types

The option names and emitted HTML attributes intentionally retain `twitter:*`
because that is the metadata protocol consumed by X.

```typescript
type XPlayerOptions = {
  url: string; // HTTPS
  width: number;
  height: number;
  stream?: string;
};

type XAppPlatform = {
  id: string;
  name?: string;
  url?: string;
};

type XAppPlatforms = {
  iphone?: XAppPlatform;
  ipad?: XAppPlatform;
  googlePlay?: XAppPlatform;
};

type RequireAtLeastOne<T, Keys extends keyof T = keyof T> =
  Keys extends keyof T
    ? Required<Pick<T, Keys>> & Partial<Omit<T, Keys>>
    : never;

type XAppOptions = RequireAtLeastOne<XAppPlatforms>;

type XCardOptions =
  | {
      twitterCard?: "summary" | "summary_large_image";
      twitterPlayer?: never;
      twitterApp?: never;
    }
  | {
      twitterCard: "player";
      twitterPlayer: XPlayerOptions;
      twitterApp?: never;
    }
  | {
      twitterCard: "app";
      twitterApp: XAppOptions;
      twitterPlayer?: never;
    };
```

The former `TwitterPlayerOptions`, `TwitterAppPlatform`, `TwitterAppOptions`,
and `TwitterCardOptions` exports remain deprecated aliases in v0.1.0.

### BaseMetaConfig

Base config for inheritance, contains only optional and common fields:

```typescript
type BaseMetaConfig = Partial<{
  siteName: string;
  siteUrl: string;
  siteAlternateNames: string[];
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageType: string;
  additionalImages: ImageMetadata[];
  keywords: string[];
  locale: string;
  alternateLocales: string[];
  alternates: AlternateLink[];
  twitterCard: "summary" | "summary_large_image";
  twitterSite: string;
  twitterCreator: string;
  fbAppId: string;
  robots: string;
  themeColor: string;
  favicon: string;
  canonical: boolean;
  appleTouchIcon: string;
  validateLength: boolean;
}>;
```

### MetaOptions

```typescript
type BaseMetaFields = {
  title: string; // Required; keep concise and descriptive
  description: string; // Required; write a useful page summary
  image: string; // Required, absolute URL, size >=1200x630
  imageAlt?: string; // Defaults to title
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  additionalImages?: ImageMetadata[];
  url: string; // Required, canonical URL
  siteName: string;
  siteUrl?: string; // Required for webpage; canonical homepage URL
  siteAlternateNames?: string[];
  keywords?: string[];
  locale?: string; // Default: "vi_VN"
  alternateLocales?: string[];
  alternates?: { hreflang: string; href: string }[];
  twitterCard?: "summary" | "summary_large_image";
  twitterSite?: string;
  twitterCreator?: string;
  fbAppId?: string;
  robots?: string; // Default: "index, follow"
  themeColor?: string;
  favicon?: string; // Default: "/favicon.ico"
  canonical?: boolean; // Default: true
  appleTouchIcon?: string;
  validateLength?: boolean; // Default: false
};

// Product type requires ProductOptions
type ProductOptions = {
  price: number; // Must be greater than 0
  currency: string; // Uppercase ISO 4217, for example USD or VND
  availability:
    | "BackOrder"
    | "Discontinued"
    | "InStock"
    | "InStoreOnly"
    | "LimitedAvailability"
    | "OnlineOnly"
    | "OutOfStock"
    | "PreOrder"
    | "PreSale"
    | "SoldOut";
  condition:
    | "NewCondition"
    | "RefurbishedCondition"
    | "UsedCondition";
  brand: string;
  sku?: string;
  mpn?: string;
  gtin?: string; // Valid GTIN-8, GTIN-12, GTIN-13, or GTIN-14
  priceValidUntil?: string;
  category?: string;
  color?: string;
  material?: string;
  pattern?: string;
  size?: string;
  shippingDetails?: ProductShippingDetails[];
  merchantReturnPolicy?: MerchantReturnPolicy;
  additionalProperties?: { name: string; value: string }[];
  reviews?: { author: string; rating: number }[];
  aggregateRating?: { ratingValue: number; reviewCount: number };
};

type ProductShippingDetails = {
  country: string; // Uppercase ISO 3166-1 alpha-2, for example US or VN
  region?: string | string[];
  rate: number; // 0 is valid for free shipping
  currency?: string; // Defaults to ProductOptions.currency
  handlingTime?: { minDays: number; maxDays: number };
  transitTime?: { minDays: number; maxDays: number };
};

type MerchantReturnPolicy = {
  applicableCountry: string | string[]; // Between 1 and 50 country codes
  returnPolicyCategory:
    | "MerchantReturnFiniteReturnWindow"
    | "MerchantReturnNotPermitted"
    | "MerchantReturnUnlimitedWindow";
  merchantReturnDays?: number; // Required for a finite return window
  returnMethod?:
    | "ReturnAtKiosk"
    | "ReturnByMail"
    | "ReturnInStore"
    | ("ReturnAtKiosk" | "ReturnByMail" | "ReturnInStore")[];
  returnFees?:
    | "FreeReturn"
    | "ReturnFeesCustomerResponsibility"
    | "ReturnShippingFees";
  returnShippingFeesAmount?: {
    value: number;
    currency?: string;
  }; // Required only when returnFees is ReturnShippingFees
};

// Article type requires ArticleOptions
type ArticleOptions = {
  author: string;
  authorUrl?: string;
  publishedDate: string; // ISO date
  modifiedDate?: string; // ISO date
  articleType?: "Article" | "BlogPosting" | "NewsArticle";
  publisherLogo?: string;
  articleSection?: string;
  articleTags?: string[];
};

type ProfileOptions = {
  name: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  gender?: "male" | "female";
  jobTitle?: string;
  sameAs?: string[];
  identifier?: string;
  dateCreated?: string;
  dateModified?: string;
};

type WebPageOptions = {
  siteUrl: string;
};

type BaseMetaOptions = BaseMetaFields & XCardOptions;

type MetaOptions =
  | (BaseMetaOptions & { type: "website" })
  | (BaseMetaOptions & { type: "webpage" } & WebPageOptions)
  | (BaseMetaOptions & { type: "product" } & ProductOptions)
  | (BaseMetaOptions & { type: "article" } & ArticleOptions)
  | (BaseMetaOptions & { type: "profile" } & ProfileOptions);
```

`twitterCard: "player"` additionally requires `twitterPlayer`; `twitterCard: "app"`
requires `twitterApp` with at least one of `iphone`, `ipad`, or `googlePlay`.
Profile pages require `ProfileOptions.name` and are emitted as a Schema.org
`ProfilePage` whose `mainEntity` is a `Person`.

Advanced App/Player configuration belongs in page overrides rather than
`BaseMetaConfig`, keeping `extendMetaOptions` type-safe. Base configuration can
still provide the two summary-card defaults.

### Type Behavior

| `type` | JSON-LD output | Additional required fields | Intended page |
| --- | --- | --- | --- |
| `website` | `WebSite` | None | Domain or subdomain homepage only |
| `webpage` | `WebPage` | `siteUrl` | Generic inner page |
| `product` | `Product` + `Offer` | `price`, `currency`, `availability`, `condition`, `brand` | Purchasable single-product page |
| `article` | `Article`, `BlogPosting`, or `NewsArticle` | `author`, `publishedDate` | Editorial content |
| `profile` | `ProfilePage` + `Person` | `name` | Person profile page |

`type: "webpage"` emits `og:type=website`, because Open Graph does not define a
separate core `webpage` value. `type: "product"`, `article`, and `profile` emit
their matching Open Graph values.

## 🔁 Migrating from v0.0.1

v0.1.0 intentionally tightens output to match current Google merchant and
structured-data requirements:

- Use `type: "website"` only for a root homepage. Change generic inner pages to
  `type: "webpage"` and provide `siteUrl`.
- Product `price` must be greater than zero.
- `DamagedCondition` is no longer accepted. Use `NewCondition`,
  `RefurbishedCondition`, or `UsedCondition`.
- A supplied breadcrumb trail must contain at least two consecutive items. The
  final item may omit `id`.
- Prefer the new `XCardOptions`, `XPlayerOptions`, `XAppOptions`, and
  `XAppPlatform` type names. Existing `Twitter*` aliases continue to compile.
- `SearchAction` remains opt-in because Google no longer shows the Sitelinks
  Search Box feature.

Recommended inner-page migration:

```typescript
// v0.0.1
const oldPage = {
  // ...
  type: "website",
  url: "https://example.com/about",
};

// v0.1.0
const page: MetaOptions = {
  // ...
  type: "webpage",
  url: "https://example.com/about",
  siteUrl: "https://example.com/",
};
```

## 🔄 Config Inheritance

You can define a base config with common values and inherit it for different pages. If you redeclare a value, it will override the base config value.

```typescript
function extendMetaOptions<T extends MetaType>(
  base: BaseMetaConfig,
  overrides: MetaOverrides<T>,
): MetaOptionsFor<T>;
```

`siteName` must exist in either `base` or `overrides`. For `webpage`, `siteUrl`
must also exist in one of them. Product, article, profile, and advanced X Card
fields remain required at compile time where applicable.

### Usage

```typescript
import { extendMetaOptions, generateMetaTags, type BaseMetaConfig } from "leaf-seo";

// Define base config common to entire website
const baseConfig = {
  siteName: "My Website",
  siteUrl: "https://example.com/",
  locale: "vi_VN",
  favicon: "https://example.com/favicon.ico",
  themeColor: "#ffffff",
  fbAppId: "123456789",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  canonical: true,
  keywords: ["website", "default"],
} satisfies BaseMetaConfig;

// Use for specific page - only need to declare required and unique fields
const pageOptions = extendMetaOptions(baseConfig, {
  title: "Home Page",
  description: "Welcome to our website",
  image: "https://example.com/home.jpg",
  url: "https://example.com",
  type: "website",
  // Other fields will be inherited from baseConfig
});

const metaTags = generateMetaTags(pageOptions);
```

### Override Values

```typescript
// If you want to override some values from base config
const productOptions = extendMetaOptions(baseConfig, {
  title: "Product",
  description: "Product description",
  image: "https://example.com/product.jpg",
  url: "https://example.com/product",
  type: "product",
  locale: "en_US", // Override locale from base
  keywords: ["product", "specific"], // Override keywords from base (complete override)
  // Other fields still inherit from baseConfig
  price: 100000,
  currency: "VND",
  availability: "InStock",
  condition: "NewCondition",
  brand: "Brand Name",
});
```

### Real-world Example

```typescript
// File: config/seo.ts
export const seoBaseConfig = {
  siteName: "My Shop",
  siteUrl: "https://example.com/",
  locale: "vi_VN",
  favicon: "https://cdn.example.com/favicon.ico",
  themeColor: "#ffffff",
  fbAppId: "123456789",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  canonical: true,
  validateLength: true,
} satisfies BaseMetaConfig;

// File: routes/products/[id]/get.ts
import { extendMetaOptions, generateMetaTags } from "leaf-seo";
import { seoBaseConfig } from "../../../config/seo";

export async function GET({ params }) {
  const product = await getProduct(params.id);

  const seoOptions = extendMetaOptions(seoBaseConfig, {
    title: product.name,
    description: product.description,
    image: product.image,
    url: `https://example.com/products/${product.id}`,
    type: "product",
    price: product.price,
    currency: "VND",
    availability: product.inStock ? "InStock" : "OutOfStock",
    condition: "NewCondition",
    brand: product.brand,
    sku: product.sku,
  });

  const metaTags = generateMetaTags(seoOptions);
  // ... render page with metaTags
}
```

## 🔒 Security

### HTML Escaping

By default, `renderHead` escapes HTML content and neutralizes `</script>` sequences inside JSON-LD:

```typescript
const options = {
  title: '<script>alert("xss")</script>',
  // ...
};

const html = renderHead(tags, schemas, options.title);
// Output: <title>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</title>
```

**Always use the default escaping unless you absolutely trust the content source.**

JSON-LD remains script-safe even when `escapeHtml: false`; this option only affects title, meta, and link attributes.

## ⚡ Best Practices

### 1. Title Length
- Keep titles concise and descriptive; search results truncate them based on available width
- Use `validateLength: true` to get warnings

### 2. Description Length
- Write a useful page summary; snippets are truncated based on the query and device
- Use `validateLength: true` to get warnings

### 3. Image Size
- Use absolute URLs
- Provide at least 1200px-wide images; use 1:1, 4:3, and 16:9 variants for articles/products when available
- Set `imageWidth`, `imageHeight`, `imageType`, and descriptive alt text
- Supported formats: JPG, PNG, WebP

### 4. Canonical URLs
- Always use absolute URLs
- Ensure URL is the canonical version

### 5. Structured Data
- Breadcrumb markup must have at least two entries; the last entry may omit `id`
- Use `website` only for a domain/subdomain homepage and `webpage` for inner pages
- Use appropriate schema types
- Validate with [Google Rich Results Test](https://search.google.com/test/rich-results)

### 6. Validation
- Use strict mode in development to catch errors early
- Validate URLs before passing to `generateMetaTags`
- Use ISO 8601 format for dates in article options

### 7. Error Handling
- Always wrap `generateMetaTags` and `generateSchemaScripts` in try-catch when using strict mode
- Check error types using `instanceof` for better error handling
- Log errors appropriately in production

## 🌐 Standards and Deployment Verification

The package generates and validates metadata; it cannot guarantee indexing,
ranking, rich-result display, or a social preview. Before launch:

- Render metadata in the initial server HTML whenever possible.
- Ensure canonical pages and all image URLs are publicly crawlable and are not
  blocked by authentication, `robots.txt`, or `noindex`.
- Keep JSON-LD values consistent with visible page content, current prices,
  stock status, shipping, and return policies.
- Test eligible schemas with the
  [Google Rich Results Test](https://search.google.com/test/rich-results) and
  general JSON-LD with the
  [Schema.org Validator](https://validator.schema.org/).
- Review the current Google documentation for
  [site names](https://developers.google.com/search/docs/appearance/site-names),
  [merchant listings](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing),
  [articles](https://developers.google.com/search/docs/appearance/structured-data/article),
  and [profile pages](https://developers.google.com/search/docs/appearance/structured-data/profile-page).
- Check social previews after deployment. X still uses the `twitter:*` protocol
  fields; use HTTPS for every public Card asset and review its current
  [developer policy](https://docs.x.com/developer-terms/policy). Open Graph behavior follows the
  [Open Graph protocol](https://ogp.me/).

Social crawlers cache previews. Updating tags does not always update an existing
shared URL immediately.

## 🧪 Testing

```bash
bun install
bun run check
# check runs typecheck, unit tests, a clean build, and a Node ESM smoke test
```

Maintainers should inspect the exact npm payload before publishing:

```bash
npm pack --dry-run
npm publish
```

## 📝 License

ISC

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
