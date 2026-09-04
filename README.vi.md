# 🌿 Leaf SEO

Bộ công cụ SEO TypeScript không phụ thuộc framework, dùng để tạo meta tags, Open Graph, X Cards và JSON-LD structured data.

![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)
![Bun](https://img.shields.io/badge/Bun-latest-black.svg)

> Tiếng Việt | [English](README.md)

## ✨ Tính Năng

- Không phụ thuộc framework, không có runtime dependency và có type TypeScript đầy đủ
- Metadata canonical, robots, favicon, theme color, locale và liên kết `hreflang`
- Open Graph với nhiều ảnh, alt text, kích thước và MIME type
- X Cards sử dụng namespace metadata `twitter:*` được X tiếp tục duy trì
- JSON-LD cho `WebSite`, `WebPage`, `Product`, `Article`, `BlogPosting`,
  `NewsArticle`, `ProfilePage` và `BreadcrumbList`
- Các field Google Merchant cho GTIN, tồn kho, tình trạng, vận chuyển và hoàn trả
- Runtime validation, strict URL validation, serialize JSON-LD an toàn và HTML escaping
- Tái sử dụng cấu hình chung qua `extendMetaOptions`

## ✅ Yêu Cầu

- Node.js 18 trở lên hoặc Bun
- Project sử dụng ESM (`import`)
- URL HTTP(S) công khai, tuyệt đối khi bật strict mode

## 📦 Cài Đặt

```bash
npm install leaf-seo
```

hoặc

```bash
bun add leaf-seo
```

## 🚀 Bắt Đầu Nhanh

### Cách Sử Dụng Cơ Bản

```typescript
import {
  generateMetaTags,
  generateSchemaScripts,
  renderHead,
  type MetaOptions,
} from "leaf-seo";

const options: MetaOptions = {
  title: "Trang Web Tuyệt Vời",
  description: "Mô tả về trang web tuyệt vời của tôi",
  image: "https://example.com/image.jpg",
  imageAlt: "Ảnh xem trước của trang web",
  url: "https://example.com/trang",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "Website Của Tôi",
};

const metaTags = generateMetaTags(options);
const schemaScripts = generateSchemaScripts(options);
const html = renderHead(metaTags, schemaScripts, options.title);
```

## 📖 Tài Liệu

### generateMetaTags

Tạo mảng các meta tags bao gồm:
- Meta tags cơ bản (charset, viewport, description, keywords, robots)
- Open Graph tags
- X Card tags (namespace metadata `twitter:*`)
- Link tags (canonical, hreflang, favicon, apple-touch-icon)

```typescript
function generateMetaTags(
  options: MetaOptions,
  config?: {
    strict?: boolean;
    customTags?: MetaTag[];
  },
): MetaTag[];
```

`strict` kiểm tra URL của trang, ảnh, site và alternate là URL HTTP(S) tuyệt
đối. URL breadcrumb được `generateSchemaScripts` kiểm tra. `customTags` nối các
metadata đã được kiểm tra vào cuối danh sách; nhờ đó consumer xử lý tag xuất
hiện sau cùng có thể chủ động override.

```typescript
import { generateMetaTags, type MetaOptions } from "leaf-seo";

const options: MetaOptions = {
  title: "Tiêu Đề Trang",
  description: "Mô tả trang",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com/trang",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "Trang Web Của Tôi",
  keywords: ["từ khóa 1", "từ khóa 2"],
  locale: "vi_VN",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  themeColor: "#ffffff",
  validateLength: true, // Cảnh báo nếu title/description quá dài
};

const tags = generateMetaTags(options);
```

Để social preview và Google chọn ảnh ổn định hơn, hãy khai báo thông tin ảnh
chính và thêm các tỷ lệ ảnh chất lượng cao khi có:

```typescript
const richImages: MetaOptions = {
  ...options,
  imageWidth: 1200,
  imageHeight: 675,
  imageType: "image/jpeg",
  additionalImages: [
    {
      url: "https://example.com/image-1x1.webp",
      alt: "Ảnh vuông",
      width: 1200,
      height: 1200,
      type: "image/webp",
    },
  ],
  alternateLocales: ["en_US"],
  alternates: [
    { hreflang: "vi", href: "https://example.com/vi/trang" },
    { hreflang: "en", href: "https://example.com/en/page" },
    { hreflang: "x-default", href: "https://example.com/page" },
  ],
};
```

`keywords` được giữ để tương thích với các hệ thống ngoài Google. Google Search bỏ qua meta keywords khi index và xếp hạng.

`generateMetaTags` không tạo thẻ không chuẩn `<meta name="title">`. Hãy truyền
title của trang vào `renderHead`; hàm này sẽ sinh phần tử `<title>` chuẩn.

### Validation & Strict Mode

Cả `generateMetaTags` và `generateSchemaScripts` luôn từ chối các field bắt buộc bị thiếu hoặc không hợp lệ. Bật strict mode để kiểm tra URL HTTP(S) tuyệt đối và ngữ nghĩa homepage/site URL tương thích Google:

```typescript
import { generateMetaTags, SEOValidationError } from "leaf-seo";

try {
  const tags = generateMetaTags(options, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError) {
    console.error("Validation thất bại:", error.message);
  }
}
```

**Luôn được kiểm tra:**

- Required fields (title, description, image, url, siteName)
- Product fields, số hữu hạn, currency và review ratings
- Article fields và ngày ISO 8601 tồn tại thực tế
- Tên người trong profile và các URL mạng xã hội tùy chọn
- Metadata ảnh, locale thay thế và hreflang
- Cấu hình X Card nâng cao
- Breadcrumb có ít nhất hai mục và position liên tiếp, bắt đầu từ 1

**Strict mode kiểm tra thêm:**

- URL trang, ảnh, site, alternate và breadcrumb phải là URL HTTP/HTTPS tuyệt đối
- URL của `website` phải là gốc domain/subdomain; trang con dùng `webpage`

`validateLength` chỉ đưa ra cảnh báo tham khảo vì công cụ tìm kiếm không dùng giới hạn ký tự cố định cho title và description.

### Custom Meta Tags

Thêm custom meta tags vào các tags đã generate:

```typescript
const customTags = [
  { name: "custom-meta", content: "custom-value" },
  { property: "custom:property", content: "custom-property-value" },
];

const tags = generateMetaTags(options, { customTags });
```

### X Cards Nâng Cao

Sau khi đổi thương hiệu, X vẫn giữ namespace metadata HTML `twitter:*`. Vì vậy
các option công khai vẫn là `twitterCard`, `twitterSite`, `twitterCreator`,
`twitterPlayer` và `twitterApp`; không sinh thẻ `x:*`. Code TypeScript mới có
thể dùng `XCardOptions`, `XPlayerOptions`, `XAppOptions` và `XAppPlatform`. Các
tên type `Twitter*` cũ vẫn tồn tại dưới dạng alias deprecated để tương thích
ngược.

Player Card và App Card dùng cấu hình riêng có type safety. Player Card yêu cầu
URL HTTPS và kích thước là số nguyên dương:

```typescript
const playerOptions: MetaOptions = {
  ...options,
  twitterCard: "player",
  twitterPlayer: {
    url: "https://example.com/embed/video",
    width: 1280,
    height: 720,
    stream: "https://example.com/video.mp4", // tùy chọn
  },
};
```

App Card yêu cầu identifier của ít nhất một nền tảng:

```typescript
const appOptions: MetaOptions = {
  ...options,
  twitterCard: "app",
  twitterApp: {
    iphone: { id: "123456789", name: "Ứng dụng", url: "myapp://home" },
    googlePlay: { id: "com.example.myapp", name: "Ứng dụng" },
  },
};
```

### generateSchemaScripts

Tạo các script JSON-LD structured data cho:
- BreadcrumbList (tùy chọn)
- Product schema
- Article schema
- WebSite schema (chỉ homepage)
- WebPage schema (trang con)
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

Khi có breadcrumb, script đầu tiên trong kết quả là `BreadcrumbList`, tiếp theo
là schema của trang/entity. Nếu không có breadcrumb, mảng chỉ chứa schema chính.

```typescript
import {
  generateSchemaScripts,
  SEOValidationError,
  SEOSchemaError,
  type MetaOptions,
  type BreadcrumbItem,
} from "leaf-seo";

const options: MetaOptions = {
  // ... các tùy chọn meta
  type: "product",
};

const breadcrumbItems: BreadcrumbItem[] = [
  { position: 1, name: "Trang Chủ", id: "https://example.com/" },
  { position: 2, name: "Sản Phẩm", id: "https://example.com/san-pham" },
  { position: 3, name: "Tên Sản Phẩm" }, // Mục cuối có thể bỏ URL
];

const schemas = generateSchemaScripts(options, breadcrumbItems);
```

**Với strict validation:**

```typescript
try {
  const schemas = generateSchemaScripts(options, breadcrumbItems, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError || error instanceof SEOSchemaError) {
    console.error("Schema validation thất bại:", error.message);
  }
}
```

`SearchAction` không còn được sinh mặc định vì Google đã dừng tính năng Sitelinks Search Box từ tháng 11/2024. Nếu một hệ thống khác cần nó, hãy bật rõ ràng bằng URL template:

```typescript
const schemas = generateSchemaScripts(options, breadcrumbItems, {
  searchUrlTemplate: "https://example.com/search?q={search_term_string}",
});
```

`searchUrlTemplate` chỉ được dùng với `type: "website"` và phải chứa chính xác
placeholder `{search_term_string}`.

### renderHead

Render meta tags và schema scripts thành chuỗi HTML.

```typescript
function renderHead(
  metaTags: MetaTag[],
  schemaScripts: SchemaScript[],
  title: string,
  config?: { escapeHtml?: boolean },
): string;
```

**HTML attributes, title và nội dung script JSON-LD được tự động escape để tránh XSS:**

```typescript
import { renderHead } from "leaf-seo";

const html = renderHead(metaTags, schemaScripts, "Tiêu Đề Trang");
// Tất cả HTML entities trong content được escape: < thành &lt;, & thành &amp;, etc.
```

**Tắt HTML escaping (chỉ dùng khi tin tưởng nguồn content):**

```typescript
// Chỉ tắt nếu bạn tin tưởng nguồn content
const html = renderHead(metaTags, schemaScripts, "Tiêu Đề Trang", {
  escapeHtml: false,
});
```

## 🎯 Các Trường Hợp Sử Dụng

### 1. Trang Chủ

```typescript
const websiteOptions: MetaOptions = {
  title: "Chào Mừng Đến Website Của Tôi",
  description: "Website tốt nhất từ trước đến nay",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com",
  type: "website",
  siteName: "Website Của Tôi",
  siteAlternateNames: ["MyWeb", "example.com"],
  locale: "vi_VN",
  validateLength: true,
};

const metaTags = generateMetaTags(websiteOptions);
const schemas = generateSchemaScripts(websiteOptions);
```

Dùng `webpage` cho mọi trang thông thường không phải homepage:

```typescript
const pageOptions: MetaOptions = {
  title: "Giới thiệu",
  description: "Giới thiệu Website Của Tôi",
  image: "https://example.com/about.jpg",
  url: "https://example.com/gioi-thieu",
  siteUrl: "https://example.com/",
  type: "webpage",
  siteName: "Website Của Tôi",
};
```

### 2. Trang Sản Phẩm

```typescript
const productOptions: MetaOptions = {
  title: "Samsung Galaxy S24 Ultra giảm đến 5Tr, lên đời trợ giá 2Tr",
  description: "Mua Samsung Galaxy S24 Ultra chính hãng - Sẵn hàng giá rẻ",
  image: "https://example.com/product.jpg",
  url: "https://example.com/san-pham/s24-ultra",
  type: "product",
  siteName: "Cửa Hàng Của Tôi",
  // Các trường dành cho sản phẩm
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
    { author: "Nguyễn Văn A", rating: 5 },
    { author: "Trần Thị B", rating: 4 },
  ],
  aggregateRating: { ratingValue: 4.5, reviewCount: 10 },
};

const metaTags = generateMetaTags(productOptions);
const schemas = generateSchemaScripts(productOptions);
```

### 3. Trang Bài Viết/Blog

```typescript
const articleOptions: MetaOptions = {
  title: "Hướng Dẫn Sử Dụng Leaf SEO",
  description: "Hướng dẫn chi tiết về cách sử dụng package Leaf SEO",
  image: "https://example.com/article.jpg",
  url: "https://example.com/bai-viet/huong-dan-leaf-seo",
  type: "article",
  siteName: "Blog Của Tôi",
  // Các trường dành cho bài viết
  author: "Nguyễn Văn A",
  publishedDate: "2025-01-15T10:00:00Z",
  modifiedDate: "2025-01-16T15:30:00Z",
  articleType: "BlogPosting",
  publisherLogo: "https://example.com/logo.png",
  articleSection: "Lập trình",
  articleTags: ["SEO", "TypeScript"],
};

const metaTags = generateMetaTags(articleOptions);
const schemas = generateSchemaScripts(articleOptions);
```

### 4. Trang Hồ Sơ

```typescript
const profileOptions: MetaOptions = {
  title: "Nguyễn Văn A - Lập Trình Viên",
  description: "Full-stack developer và người đóng góp mã nguồn mở",
  image: "https://example.com/profile.jpg",
  url: "https://example.com/ho-so/nguyen-van-a",
  type: "profile",
  siteName: "Website Của Tôi",
  name: "Nguyễn Văn A",
  firstName: "Văn A",
  lastName: "Nguyễn",
  username: "nguyenvana",
  jobTitle: "Lập Trình Viên",
  sameAs: ["https://github.com/nguyenvana"],
  identifier: "person-nguyen-van-a",
  dateCreated: "2024-01-01",
  dateModified: "2026-09-04",
};

const metaTags = generateMetaTags(profileOptions);
const schemas = generateSchemaScripts(profileOptions);
```

## 🛡️ Xử Lý Lỗi

### Error Classes

Package export các error classes tùy chỉnh để xử lý lỗi tốt hơn:

```typescript
import {
  SEOValidationError,
  SEOSchemaError,
} from "leaf-seo";

try {
  const tags = generateMetaTags(invalidOptions, { strict: true });
} catch (error) {
  if (error instanceof SEOValidationError) {
    // Xử lý lỗi validation
    console.error("Lỗi validation:", error.message);
  } else if (error instanceof SEOSchemaError) {
    // Xử lý lỗi schema
    console.error("Lỗi schema:", error.message);
  }
}
```

### Type Guards

Kiểm tra type-safe cho các option types:

```typescript
import { isProductOptions, isArticleOptions, isProfileOptions } from "leaf-seo";

if (isProductOptions(options)) {
  // TypeScript biết options có price, brand, etc.
  console.log(options.price, options.brand);
}

if (isArticleOptions(options)) {
  // TypeScript biết options có author, publishedDate
  console.log(options.author, options.publishedDate);
}

if (isProfileOptions(options)) {
  // TypeScript biết options có tên người tách biệt với title
  console.log(options.name, options.sameAs);
}
```

## 🔧 Định Nghĩa Kiểu Dữ Liệu

### Các Type Dùng Chung

```typescript
type ImageMetadata = {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  type?: string; // image/jpeg, image/png, image/webp, ...
};

type AlternateLink = {
  hreflang: string; // Mã ngôn ngữ BCP 47 hoặc x-default
  href: string;
};

type BreadcrumbItem = {
  position: number; // Liên tiếp và bắt đầu từ 1
  name: string;
  id?: string; // Bắt buộc trừ mục cuối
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

### Các Type X Card

Tên option và HTML attribute được sinh ra chủ động giữ `twitter:*` vì đây là
giao thức metadata mà X sử dụng.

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

Các export `TwitterPlayerOptions`, `TwitterAppPlatform`, `TwitterAppOptions` và
`TwitterCardOptions` cũ vẫn được giữ dưới dạng alias deprecated trong v0.1.0.

### BaseMetaConfig

Config cơ sở để kế thừa, chỉ chứa các field optional và common:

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
  title: string; // Bắt buộc, nên ngắn gọn và mô tả đúng nội dung
  description: string; // Bắt buộc, nên là bản tóm tắt hữu ích
  image: string; // Bắt buộc, URL tuyệt đối, kích thước >=1200x630
  imageAlt?: string; // Mặc định dùng title
  imageWidth?: number;
  imageHeight?: number;
  imageType?: string;
  additionalImages?: ImageMetadata[];
  url: string; // Bắt buộc, URL chuẩn
  siteName: string;
  siteUrl?: string; // Bắt buộc với webpage; URL homepage chuẩn
  siteAlternateNames?: string[];
  keywords?: string[];
  locale?: string; // Mặc định: "vi_VN"
  alternateLocales?: string[];
  alternates?: { hreflang: string; href: string }[];
  twitterCard?: "summary" | "summary_large_image";
  twitterSite?: string;
  twitterCreator?: string;
  fbAppId?: string;
  robots?: string; // Mặc định: "index, follow"
  themeColor?: string;
  favicon?: string; // Mặc định: "/favicon.ico"
  canonical?: boolean; // Mặc định: true
  appleTouchIcon?: string;
  validateLength?: boolean; // Mặc định: false
};

// Loại product yêu cầu ProductOptions
type ProductOptions = {
  price: number; // Phải lớn hơn 0
  currency: string; // ISO 4217 viết hoa, ví dụ USD hoặc VND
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
  gtin?: string; // GTIN-8, GTIN-12, GTIN-13 hoặc GTIN-14 hợp lệ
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
  country: string; // ISO 3166-1 alpha-2 viết hoa, ví dụ US hoặc VN
  region?: string | string[];
  rate: number; // Có thể bằng 0 khi miễn phí vận chuyển
  currency?: string; // Mặc định dùng ProductOptions.currency
  handlingTime?: { minDays: number; maxDays: number };
  transitTime?: { minDays: number; maxDays: number };
};

type MerchantReturnPolicy = {
  applicableCountry: string | string[]; // Từ 1 đến 50 mã quốc gia
  returnPolicyCategory:
    | "MerchantReturnFiniteReturnWindow"
    | "MerchantReturnNotPermitted"
    | "MerchantReturnUnlimitedWindow";
  merchantReturnDays?: number; // Bắt buộc với finite return window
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
  }; // Chỉ bắt buộc khi returnFees là ReturnShippingFees
};

// Loại article yêu cầu ArticleOptions
type ArticleOptions = {
  author: string;
  authorUrl?: string;
  publishedDate: string; // Ngày ISO
  modifiedDate?: string; // Ngày ISO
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

`twitterCard: "player"` yêu cầu thêm `twitterPlayer`; `twitterCard: "app"`
yêu cầu `twitterApp` với ít nhất một trong các nền tảng `iphone`, `ipad` hoặc
`googlePlay`. Trang profile yêu cầu `ProfileOptions.name` và được xuất thành
Schema.org `ProfilePage` với `Person` nằm trong `mainEntity`.

Cấu hình App/Player nâng cao phải nằm trong page overrides thay vì
`BaseMetaConfig` để `extendMetaOptions` giữ được type safety. Base config vẫn có
thể đặt mặc định cho hai loại summary card.

### Hành Vi Theo Type

| `type` | JSON-LD được sinh | Field bắt buộc thêm | Trang phù hợp |
| --- | --- | --- | --- |
| `website` | `WebSite` | Không | Chỉ homepage gốc domain hoặc subdomain |
| `webpage` | `WebPage` | `siteUrl` | Trang con thông thường |
| `product` | `Product` + `Offer` | `price`, `currency`, `availability`, `condition`, `brand` | Trang mua một sản phẩm cụ thể |
| `article` | `Article`, `BlogPosting` hoặc `NewsArticle` | `author`, `publishedDate` | Nội dung bài viết |
| `profile` | `ProfilePage` + `Person` | `name` | Trang hồ sơ cá nhân |

`type: "webpage"` sinh `og:type=website` vì Open Graph không có giá trị core
`webpage` riêng. Các type `product`, `article` và `profile` sinh giá trị Open
Graph tương ứng.

## 🔁 Nâng Cấp Từ v0.0.1

v0.1.0 chủ động siết output để phù hợp yêu cầu structured data và Google
Merchant hiện hành:

- Chỉ dùng `type: "website"` cho homepage gốc. Đổi trang con thông thường sang
  `type: "webpage"` và cung cấp `siteUrl`.
- `price` của Product phải lớn hơn 0.
- Không còn chấp nhận `DamagedCondition`. Hãy dùng `NewCondition`,
  `RefurbishedCondition` hoặc `UsedCondition`.
- Khi truyền breadcrumb, danh sách phải có ít nhất hai mục liên tiếp. Mục cuối
  có thể bỏ `id`.
- Ưu tiên các tên type mới `XCardOptions`, `XPlayerOptions`, `XAppOptions` và
  `XAppPlatform`. Alias `Twitter*` cũ vẫn compile bình thường.
- `SearchAction` vẫn là opt-in vì Google không còn hiển thị tính năng Sitelinks
  Search Box.

Cách nâng cấp trang con được khuyến nghị:

```typescript
// v0.0.1
const oldPage = {
  // ...
  type: "website",
  url: "https://example.com/gioi-thieu",
};

// v0.1.0
const page: MetaOptions = {
  // ...
  type: "webpage",
  url: "https://example.com/gioi-thieu",
  siteUrl: "https://example.com/",
};
```

## 🔄 Kế Thừa Config (Inheritance)

Bạn có thể định nghĩa một base config với các giá trị chung và kế thừa nó cho các trang khác nhau. Nếu khai báo lại thì sẽ ghi đè giá trị từ base config.

```typescript
function extendMetaOptions<T extends MetaType>(
  base: BaseMetaConfig,
  overrides: MetaOverrides<T>,
): MetaOptionsFor<T>;
```

`siteName` phải có trong `base` hoặc `overrides`. Với `webpage`, `siteUrl` cũng
phải xuất hiện ở một trong hai nơi. Các field của Product, Article, Profile và X
Card nâng cao vẫn được TypeScript bắt buộc khi phù hợp.

### Cách Sử Dụng

```typescript
import { extendMetaOptions, generateMetaTags, type BaseMetaConfig } from "leaf-seo";

// Định nghĩa base config chung cho toàn bộ website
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

// Sử dụng cho trang cụ thể - chỉ cần khai báo các field bắt buộc và unique
const pageOptions = extendMetaOptions(baseConfig, {
  title: "Trang Chủ",
  description: "Chào mừng đến với website của chúng tôi",
  image: "https://example.com/home.jpg",
  url: "https://example.com",
  type: "website",
  // Các field khác sẽ được kế thừa từ baseConfig
});

const metaTags = generateMetaTags(pageOptions);
```

### Override Giá Trị

```typescript
// Nếu muốn ghi đè một số giá trị từ base config
const productOptions = extendMetaOptions(baseConfig, {
  title: "Sản Phẩm",
  description: "Mô tả sản phẩm",
  image: "https://example.com/product.jpg",
  url: "https://example.com/product",
  type: "product",
  locale: "en_US", // Override locale từ base
  keywords: ["product", "specific"], // Override keywords từ base (ghi đè hoàn toàn)
  // Các field khác vẫn kế thừa từ baseConfig
  price: 100000,
  currency: "VND",
  availability: "InStock",
  condition: "NewCondition",
  brand: "Brand Name",
});
```

### Ví Dụ Thực Tế

```typescript
// File: config/seo.ts
export const seoBaseConfig = {
  siteName: "CELLPHONES",
  siteUrl: "https://example.com/",
  locale: "vi_VN",
  favicon: "https://cdn.example.com/favicon.ico",
  themeColor: "#ffffff",
  fbAppId: "112980886043945",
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
  // ... render page với metaTags
}
```

## 🔒 Bảo Mật

### HTML Escaping

Mặc định, `renderHead` escape HTML content và vô hiệu hóa chuỗi `</script>` bên trong JSON-LD:

```typescript
const options = {
  title: '<script>alert("xss")</script>',
  // ...
};

const html = renderHead(tags, schemas, options.title);
// Output: <title>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</title>
```

**Luôn sử dụng escaping mặc định trừ khi bạn hoàn toàn tin tưởng nguồn content.**

JSON-LD vẫn an toàn trong script khi `escapeHtml: false`; option này chỉ ảnh hưởng title, meta và link attributes.

## ⚡ Thực Hành Tốt Nhất

### 1. Độ Dài Tiêu Đề
- Viết title ngắn gọn, đúng nội dung; kết quả tìm kiếm sẽ cắt tùy chiều rộng hiển thị
- Sử dụng `validateLength: true` để nhận cảnh báo

### 2. Độ Dài Mô Tả
- Viết bản tóm tắt hữu ích; snippet được cắt tùy truy vấn và thiết bị
- Sử dụng `validateLength: true` để nhận cảnh báo

### 3. Kích Thước Hình Ảnh
- Sử dụng URL tuyệt đối
- Dùng ảnh rộng tối thiểu 1200px; với article/product nên có các tỷ lệ 1:1, 4:3 và 16:9
- Khai báo `imageWidth`, `imageHeight`, `imageType` và alt mô tả đúng ảnh
- Định dạng hỗ trợ: JPG, PNG, WebP

### 4. URL Canonical
- Luôn sử dụng URL tuyệt đối
- Đảm bảo URL là phiên bản chuẩn

### 5. Structured Data
- Breadcrumb phải có ít nhất hai mục; mục cuối có thể bỏ `id`
- Chỉ dùng `website` cho homepage gốc domain/subdomain; trang con dùng `webpage`
- Sử dụng các loại schema phù hợp
- Xác thực với [Google Rich Results Test](https://search.google.com/test/rich-results)

### 6. Validation
- Sử dụng strict mode trong development để bắt lỗi sớm
- Validate URLs trước khi truyền vào `generateMetaTags`
- Sử dụng định dạng ISO 8601 cho dates trong article options

### 7. Error Handling
- Luôn wrap `generateMetaTags` và `generateSchemaScripts` trong try-catch khi dùng strict mode
- Kiểm tra error types bằng `instanceof` để xử lý lỗi tốt hơn
- Log errors phù hợp trong production

## 🌐 Tiêu Chuẩn Và Kiểm Tra Sau Khi Deploy

Package sinh và kiểm tra metadata; package không thể đảm bảo việc index, thứ
hạng, hiển thị rich result hoặc social preview. Trước khi ra mắt:

- Nên render metadata ngay trong HTML ban đầu từ server.
- Bảo đảm trang canonical và mọi URL ảnh đều được truy cập công khai, không bị
  chặn bởi đăng nhập, `robots.txt` hoặc `noindex`.
- Giữ giá trị JSON-LD khớp với nội dung hiển thị, giá hiện tại, tồn kho, chính
  sách vận chuyển và hoàn trả.
- Kiểm tra schema đủ điều kiện bằng
  [Google Rich Results Test](https://search.google.com/test/rich-results) và
  JSON-LD tổng quát bằng
  [Schema.org Validator](https://validator.schema.org/).
- Đối chiếu tài liệu Google hiện hành cho
  [site name](https://developers.google.com/search/docs/appearance/site-names),
  [merchant listing](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing),
  [article](https://developers.google.com/search/docs/appearance/structured-data/article)
  và [profile page](https://developers.google.com/search/docs/appearance/structured-data/profile-page).
- Kiểm tra social preview sau khi deploy. X vẫn dùng các field giao thức
  `twitter:*`; hãy dùng HTTPS cho mọi tài nguyên Card công khai và đối chiếu
  [chính sách developer hiện hành của X](https://docs.x.com/developer-terms/policy). Open Graph tuân theo
  [Open Graph protocol](https://ogp.me/).

Crawler mạng xã hội có cache preview, vì vậy việc đổi tag không phải lúc nào
cũng cập nhật ngay URL đã từng được chia sẻ.

## 🧪 Kiểm Thử

```bash
bun install
bun run check
# check chạy typecheck, unit test, clean build và Node ESM smoke test
```

Maintainer nên kiểm tra chính xác nội dung gói npm trước khi phát hành:

```bash
npm pack --dry-run
npm publish
```

## 📝 Giấy Phép

ISC

## 🤝 Đóng Góp

Mọi đóng góp đều được chào đón! Vui lòng gửi Pull Request.
