# 🌿 Leaf SEO

SEO helper utilities for Leaf framework - Generate meta tags, Open Graph, Twitter Cards, and JSON-LD schema.

![Version](https://img.shields.io/badge/version-0.0.1-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)
![Bun](https://img.shields.io/badge/Bun-latest-black.svg)

> 📖 [Tiếng Việt](README.vi.md) | English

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
import { generateMetaTags, generateSchemaScripts, renderHead } from "leaf-seo";

const options = {
  title: "My Awesome Page",
  description: "This is a description of my awesome page",
  image: "https://example.com/image.jpg",
  url: "https://example.com/page",
  type: "website",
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
- Twitter Card tags
- Link tags (canonical, favicon, apple-touch-icon)

```typescript
import { generateMetaTags, type MetaOptions } from "leaf-seo";

const options: MetaOptions = {
  title: "Page Title",
  description: "Page description",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com/page",
  type: "website",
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

### Validation & Strict Mode

By default, `generateMetaTags` will only show warnings for invalid data. Enable strict mode to throw errors:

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

**Strict mode validates:**
- Required fields (title, description, image, url, siteName)
- URL format (must be valid http/https URL)
- Product fields (price, currency, brand, availability, condition)
- Article fields (author, publishedDate must be ISO 8601)
- Review ratings (must be 1-5)
- Title/description length

### Custom Meta Tags

Add custom meta tags to the generated tags:

```typescript
const customTags = [
  { name: "custom-meta", content: "custom-value" },
  { property: "custom:property", content: "custom-property-value" },
];

const tags = generateMetaTags(options, { customTags });
```

### generateSchemaScripts

Generates JSON-LD structured data scripts for:
- BreadcrumbList (optional)
- Product schema
- Article schema
- Website schema
- Profile schema

```typescript
import { generateSchemaScripts, type MetaOptions, type BreadcrumbItem } from "leaf-seo";

const options: MetaOptions = {
  // ... meta options
  type: "product",
};

const breadcrumbItems: BreadcrumbItem[] = [
  { position: 1, name: "Home", id: "https://example.com/" },
  { position: 2, name: "Products", id: "https://example.com/products" },
  { position: 3, name: "Product Name", id: "https://example.com/products/123" },
];

const schemas = generateSchemaScripts(options, breadcrumbItems);
```

**With strict validation:**

```typescript
try {
  const schemas = generateSchemaScripts(options, breadcrumbItems, { strict: true });
} catch (error) {
  if (error instanceof SEOSchemaError) {
    console.error("Schema validation failed:", error.message);
  }
}
```

### renderHead

Renders meta tags and schema scripts as HTML string.

**HTML is automatically escaped to prevent XSS attacks:**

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

### 1. Website Page

```typescript
const websiteOptions: MetaOptions = {
  title: "Welcome to My Website",
  description: "The best website ever",
  image: "https://example.com/og-image.jpg",
  url: "https://example.com",
  type: "website",
  siteName: "My Website",
  locale: "en_US",
  validateLength: true,
};

const metaTags = generateMetaTags(websiteOptions);
const schemas = generateSchemaScripts(websiteOptions);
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
import { isProductOptions, isArticleOptions } from "leaf-seo";

if (isProductOptions(options)) {
  // TypeScript knows options has price, brand, etc.
  console.log(options.price, options.brand);
}

if (isArticleOptions(options)) {
  // TypeScript knows options has author, publishedDate
  console.log(options.author, options.publishedDate);
}
```

## 🔧 Type Definitions

### BaseMetaConfig

Base config for inheritance, contains only optional and common fields:

```typescript
type BaseMetaConfig = Partial<{
  siteName: string;
  keywords: string[];
  locale: string;
  twitterCard: "summary" | "summary_large_image" | "app" | "player";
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
type BaseMetaOptions = {
  title: string; // Required, recommended <60 chars
  description: string; // Required, recommended 150-160 chars
  image: string; // Required, absolute URL, size >=1200x630
  url: string; // Required, canonical URL
  type: "website" | "article" | "product" | "profile";
  siteName: string;
  keywords?: string[];
  locale?: string; // Default: "vi_VN"
  twitterCard?: "summary" | "summary_large_image" | "app" | "player";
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
  price: number;
  currency: string;
  availability: "InStock" | "OutOfStock" | "PreOrder";
  condition: "NewCondition" | "UsedCondition";
  brand: string;
  sku?: string;
  mpn?: string;
  additionalProperties?: { name: string; value: string }[];
  reviews?: { author: string; rating: number }[];
  aggregateRating?: { ratingValue: number; reviewCount: number };
};

// Article type requires ArticleOptions
type ArticleOptions = {
  author: string;
  publishedDate: string; // ISO date
  modifiedDate?: string; // ISO date
};
```

## 🔄 Config Inheritance

You can define a base config with common values and inherit it for different pages. If you redeclare a value, it will override the base config value.

### Usage

```typescript
import { extendMetaOptions, generateMetaTags, type BaseMetaConfig } from "leaf-seo";

// Define base config common to entire website
const baseConfig: BaseMetaConfig = {
  siteName: "My Website",
  locale: "vi_VN",
  favicon: "https://example.com/favicon.ico",
  themeColor: "#ffffff",
  fbAppId: "123456789",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  canonical: true,
  keywords: ["website", "default"],
};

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
export const seoBaseConfig: BaseMetaConfig = {
  siteName: "My Shop",
  locale: "vi_VN",
  favicon: "https://cdn.example.com/favicon.ico",
  themeColor: "#ffffff",
  fbAppId: "123456789",
  twitterCard: "summary_large_image",
  robots: "index, follow",
  canonical: true,
  validateLength: true,
};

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

By default, `renderHead` escapes all HTML content to prevent XSS attacks:

```typescript
const options = {
  title: '<script>alert("xss")</script>',
  // ...
};

const html = renderHead(tags, schemas, options.title);
// Output: <title>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</title>
```

**Always use the default escaping unless you absolutely trust the content source.**

## ⚡ Best Practices

### 1. Title Length
- Keep title under 60 characters (or 580 pixels)
- Use `validateLength: true` to get warnings

### 2. Description Length
- Recommended: 150-160 characters
- Use `validateLength: true` to get warnings

### 3. Image Size
- Use absolute URLs
- Recommended size: >=1200x630 pixels
- Supported formats: JPG, PNG, WebP

### 4. Canonical URLs
- Always use absolute URLs
- Ensure URL is the canonical version

### 5. Structured Data
- Always include breadcrumbs for better navigation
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

## 🧪 Testing

```bash
bun test
```

## 📝 License

ISC

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

