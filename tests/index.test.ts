import { test, expect } from "bun:test";
import {
  generateMetaTags,
  generateSchemaScripts,
  renderHead,
  extendMetaOptions,
  isProductOptions,
  isArticleOptions,
  SEOValidationError,
  SEOSchemaError,
  type MetaOptions,
  type BaseMetaConfig,
} from "../src/index";

test("generateMetaTags - website type", () => {
  const options: MetaOptions = {
    title: "My Website",
    description: "Welcome to my website",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const tags = generateMetaTags(options);

  expect(tags.length).toBeGreaterThan(0);
  expect(tags.some((tag) => "name" in tag && tag.name === "title")).toBeFalsy(); // Title được render riêng
  expect(
    tags.some((tag) => "name" in tag && tag.name === "description")
  ).toBeTruthy();
  expect(
    tags.some((tag) => "property" in tag && tag.property === "og:title")
  ).toBeTruthy();
  expect(
    tags.some((tag) => "property" in tag && tag.property === "og:type")
  ).toBeTruthy();
  expect(
    tags.some(
      (tag) =>
        "property" in tag &&
        tag.property === "og:type" &&
        tag.content === "website"
    )
  ).toBeTruthy();
  expect(
    tags.some((tag) => "name" in tag && tag.name === "twitter:card")
  ).toBeTruthy();
  expect(
    tags.some((tag) => "rel" in tag && tag.rel === "canonical")
  ).toBeTruthy();
});

test("generateMetaTags - product type", () => {
  const options: MetaOptions = {
    title: "Product Name",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "My Shop",
    price: 100000,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand Name",
  };

  const tags = generateMetaTags(options);
  expect(tags.length).toBeGreaterThan(0);
  expect(
    tags.some(
      (tag) =>
        "property" in tag &&
        tag.property === "og:type" &&
        tag.content === "product"
    )
  ).toBeTruthy();
});

test("generateMetaTags - article type", () => {
  const options: MetaOptions = {
    title: "Article Title",
    description: "Article description",
    image: "https://example.com/article.jpg",
    url: "https://example.com/article",
    type: "article",
    siteName: "My Blog",
    author: "John Doe",
    publishedDate: "2025-01-15T10:00:00Z",
  };

  const tags = generateMetaTags(options);
  expect(tags.length).toBeGreaterThan(0);
  expect(
    tags.some(
      (tag) =>
        "property" in tag &&
        tag.property === "og:type" &&
        tag.content === "article"
    )
  ).toBeTruthy();
});

test("generateMetaTags - with keywords", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
    keywords: ["keyword1", "keyword2", "keyword3"],
  };

  const tags = generateMetaTags(options);
  const keywordsTag = tags.find(
    (tag) => "name" in tag && tag.name === "keywords"
  );
  expect(keywordsTag).toBeDefined();
  expect("content" in keywordsTag! && keywordsTag.content).toBe(
    "keyword1, keyword2, keyword3"
  );
});

test("generateMetaTags - with custom favicon", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
    favicon: "https://example.com/favicon.ico",
  };

  const tags = generateMetaTags(options);
  const faviconTag = tags.find((tag) => "rel" in tag && tag.rel === "icon");
  expect(faviconTag).toBeDefined();
  expect("href" in faviconTag! && faviconTag.href).toBe(
    "https://example.com/favicon.ico"
  );
});

test("generateMetaTags - without canonical", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
    canonical: false,
  };

  const tags = generateMetaTags(options);
  const canonicalTag = tags.find(
    (tag) => "rel" in tag && tag.rel === "canonical"
  );
  expect(canonicalTag).toBeUndefined();
});

test("generateSchemaScripts - website type", () => {
  const options: MetaOptions = {
    title: "My Website",
    description: "Welcome to my website",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const schemas = generateSchemaScripts(options);
  expect(schemas.length).toBe(1);
  expect(schemas[0].type).toBe("application/ld+json");

  const schema = JSON.parse(schemas[0].content);
  expect(schema["@type"]).toBe("WebSite");
  expect(schema.name).toBe("My Website");
  expect(schema.potentialAction).toBeDefined();
  expect(schema.potentialAction["@type"]).toBe("SearchAction");
});

test("generateSchemaScripts - product type", () => {
  const options: MetaOptions = {
    title: "Product Name",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "My Shop",
    price: 100000,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand Name",
    sku: "SKU123",
  };

  const schemas = generateSchemaScripts(options);
  expect(schemas.length).toBe(1);

  const schema = JSON.parse(schemas[0].content);
  expect(schema["@type"]).toBe("Product");
  expect(schema.offers).toBeDefined();
  expect(schema.offers.price).toBe(100000);
  expect(schema.offers.priceCurrency).toBe("VND");
  expect(schema.brand).toBeDefined();
  expect(schema.brand.name).toBe("Brand Name");
  expect(schema.sku).toBe("SKU123");
});

test("generateSchemaScripts - article type", () => {
  const options: MetaOptions = {
    title: "Article Title",
    description: "Article description",
    image: "https://example.com/article.jpg",
    url: "https://example.com/article",
    type: "article",
    siteName: "My Blog",
    author: "John Doe",
    publishedDate: "2025-01-15T10:00:00Z",
    modifiedDate: "2025-01-16T15:30:00Z",
  };

  const schemas = generateSchemaScripts(options);
  expect(schemas.length).toBe(1);

  const schema = JSON.parse(schemas[0].content);
  expect(schema["@type"]).toBe("Article");
  expect(schema.author).toBeDefined();
  expect(schema.author.name).toBe("John Doe");
  expect(schema.datePublished).toBe("2025-01-15T10:00:00Z");
  expect(schema.dateModified).toBe("2025-01-16T15:30:00Z");
});

test("generateSchemaScripts - with breadcrumbs", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "My Site",
  };

  const breadcrumbItems = [
    { position: 1, name: "Home", id: "https://example.com/" },
    { position: 2, name: "Page", id: "https://example.com/page" },
  ];

  const schemas = generateSchemaScripts(options, breadcrumbItems);
  expect(schemas.length).toBe(2); // Breadcrumb + main schema

  const breadcrumbSchema = JSON.parse(schemas[0].content);
  expect(breadcrumbSchema["@type"]).toBe("BreadcrumbList");
  expect(breadcrumbSchema.itemListElement).toBeDefined();
  expect(breadcrumbSchema.itemListElement.length).toBe(2);
  expect(breadcrumbSchema.itemListElement[0].item.name).toBe("Home");
  expect(breadcrumbSchema.itemListElement[1].item.name).toBe("Page");
});

test("generateSchemaScripts - product with reviews", () => {
  const options: MetaOptions = {
    title: "Product Name",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "My Shop",
    price: 100000,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand Name",
    reviews: [
      { author: "User 1", rating: 5 },
      { author: "User 2", rating: 4 },
    ],
    aggregateRating: { ratingValue: 4.5, reviewCount: 10 },
  };

  const schemas = generateSchemaScripts(options);
  const schema = JSON.parse(schemas[0].content);

  expect(schema.review).toBeDefined();
  expect(schema.review.length).toBe(2);
  expect(schema.review[0].author.name).toBe("User 1");
  expect(schema.review[0].reviewRating.ratingValue).toBe(5);

  expect(schema.aggregateRating).toBeDefined();
  expect(schema.aggregateRating.ratingValue).toBe(4.5);
  expect(schema.aggregateRating.reviewCount).toBe(10);
});

test("renderHead - basic usage", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const metaTags = generateMetaTags(options);
  const schemaScripts = generateSchemaScripts(options);
  const html = renderHead(metaTags, schemaScripts, "Page Title");

  expect(html).toContain("<title>Page Title</title>");
  expect(html).toContain('<meta name="description"');
  expect(html).toContain('<meta property="og:title"');
  expect(html).toContain('<script type="application/ld+json">');
});

test("renderHead - all tag types", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
    favicon: "https://example.com/favicon.ico",
    keywords: ["test"],
  };

  const metaTags = generateMetaTags(options);
  const schemaScripts = generateSchemaScripts(options);
  const html = renderHead(metaTags, schemaScripts, "Page Title");

  expect(html).toContain('<meta charset="utf-8">');
  expect(html).toContain('<link rel="canonical"');
  expect(html).toContain('<link rel="icon"');
  expect(html).toContain('<meta name="keywords"');
  expect(html).toContain('<meta property="og:');
  expect(html).toContain('<meta name="twitter:');
});

// ============================================================================
// Validation Tests
// ============================================================================

test("generateMetaTags - throws error when title is empty (strict mode)", () => {
  const options: MetaOptions = {
    title: "",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "title is required"
  );
});

test("generateMetaTags - throws error when description is missing (strict mode)", () => {
  const options: any = {
    title: "Title",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
});

test("generateMetaTags - throws error when product missing required fields (strict mode)", () => {
  const options: any = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "My Shop",
    // Missing price, currency, brand, etc.
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
});

test("generateMetaTags - validates product price is non-negative", () => {
  const options: MetaOptions = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "My Shop",
    price: -100, // Invalid
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "price must be a non-negative number"
  );
});

test("generateMetaTags - validates article publishedDate format", () => {
  const options: MetaOptions = {
    title: "Article",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "article",
    siteName: "My Blog",
    author: "Author",
    publishedDate: "invalid-date", // Invalid format
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "publishedDate must be a valid ISO 8601 date"
  );
});

test("generateMetaTags - validates product review ratings", () => {
  const options: MetaOptions = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "My Shop",
    price: 100,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
    reviews: [{ author: "User", rating: 10 }], // Invalid rating
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
});

test("generateMetaTags - accepts custom tags", () => {
  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const customTags = [
    { name: "custom-meta", content: "custom-value" },
    { property: "custom:property", content: "custom-property-value" },
  ];

  const tags = generateMetaTags(options, { customTags });
  expect(tags.length).toBeGreaterThan(15); // Base tags + custom tags
});

// ============================================================================
// Type Guards Tests
// ============================================================================

test("isProductOptions - correctly identifies product options", () => {
  const websiteOptions: MetaOptions = {
    title: "Title",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "Site",
  };

  const productOptions: MetaOptions = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "Site",
    price: 100,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
  };

  expect(isProductOptions(websiteOptions)).toBe(false);
  expect(isProductOptions(productOptions)).toBe(true);
});

test("isArticleOptions - correctly identifies article options", () => {
  const websiteOptions: MetaOptions = {
    title: "Title",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "Site",
  };

  const articleOptions: MetaOptions = {
    title: "Article",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "article",
    siteName: "Site",
    author: "Author",
    publishedDate: "2025-01-15T10:00:00Z",
  };

  expect(isArticleOptions(websiteOptions)).toBe(false);
  expect(isArticleOptions(articleOptions)).toBe(true);
});

// ============================================================================
// HTML Escaping Tests
// ============================================================================

test("renderHead - escapes HTML to prevent XSS", () => {
  const options: MetaOptions = {
    title: '<script>alert("xss")</script>',
    description: 'Description with "quotes" & <tags>',
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const metaTags = generateMetaTags(options);
  const schemaScripts = generateSchemaScripts(options);
  const html = renderHead(metaTags, schemaScripts, options.title);

  expect(html).not.toContain('<script>alert("xss")</script>');
  expect(html).toContain("&lt;script&gt;");
  expect(html).toContain("&quot;");
  expect(html).toContain("&amp;");
  expect(html).not.toContain('<meta name="description" content="Description with "quotes"');
  expect(html).toContain("&quot;quotes&quot;");
});

test("renderHead - can disable HTML escaping", () => {
  const options: MetaOptions = {
    title: "Safe Title",
    description: "Safe Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const metaTags = generateMetaTags(options);
  const schemaScripts = generateSchemaScripts(options);
  const html = renderHead(metaTags, schemaScripts, options.title, {
    escapeHtml: false,
  });

  expect(html).toContain('<title>Safe Title</title>');
});

// ============================================================================
// Error Handling Tests
// ============================================================================

test("generateSchemaScripts - throws error for invalid product options in strict mode", () => {
  const options: any = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "My Shop",
    // Missing required fields: price, currency, brand, availability, condition
  };

  expect(() => generateSchemaScripts(options, undefined, { strict: true })).toThrow(
    SEOValidationError
  );
});

test("renderHead - handles invalid JSON in schema scripts gracefully", () => {
  const options: MetaOptions = {
    title: "Title",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "Site",
  };

  const metaTags = generateMetaTags(options);
  const invalidSchemas = [
    { type: "application/ld+json", content: "invalid json {" },
  ];

  // Should not throw, but skip invalid schema
  const html = renderHead(metaTags, invalidSchemas, options.title);
  expect(html).toBeDefined();
  expect(html).toContain("<title>");
});

// ============================================================================
// URL Validation Tests (strict mode)
// ============================================================================

test("generateMetaTags - validates URL format in strict mode", () => {
  const options: MetaOptions = {
    title: "Title",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "not-a-valid-url", // Invalid URL
    type: "website",
    siteName: "My Site",
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "url is not a valid URL"
  );
});

test("generateMetaTags - validates image URL format in strict mode", () => {
  const options: MetaOptions = {
    title: "Title",
    description: "Description",
    image: "not-a-valid-url", // Invalid URL
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    SEOValidationError
  );
  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "image is not a valid URL"
  );
});

test("extendMetaOptions - kế thừa từ base config", () => {
  const baseConfig: BaseMetaConfig = {
    siteName: "My Website",
    locale: "vi_VN",
    favicon: "https://example.com/favicon.ico",
    themeColor: "#ffffff",
    fbAppId: "123456789",
    twitterCard: "summary_large_image",
    robots: "index, follow",
    canonical: true,
    keywords: ["keyword1", "keyword2"],
  };

  const specificOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website" as const,
    // Chỉ khai báo title, description, image, url, type
    // Các field khác sẽ được kế thừa từ baseConfig
  };

  const merged = extendMetaOptions(baseConfig, specificOptions);

  expect(merged.title).toBe("Page Title");
  expect(merged.description).toBe("Page description");
  expect(merged.siteName).toBe("My Website"); // Kế thừa từ base
  expect(merged.locale).toBe("vi_VN"); // Kế thừa từ base
  expect(merged.favicon).toBe("https://example.com/favicon.ico"); // Kế thừa từ base
  expect(merged.themeColor).toBe("#ffffff"); // Kế thừa từ base
  expect(merged.fbAppId).toBe("123456789"); // Kế thừa từ base
});

test("extendMetaOptions - override giá trị từ base", () => {
  const baseConfig: BaseMetaConfig = {
    siteName: "Default Site",
    locale: "vi_VN",
    favicon: "https://example.com/default-favicon.ico",
    keywords: ["default", "keyword"],
  };

  const specificOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website" as const,
    siteName: "Overridden Site", // Override base
    favicon: "https://example.com/custom-favicon.ico", // Override base
    keywords: ["specific", "keyword"], // Override base
  };

  const merged = extendMetaOptions(baseConfig, specificOptions);

  expect(merged.siteName).toBe("Overridden Site"); // Đã override
  expect(merged.locale).toBe("vi_VN"); // Giữ nguyên từ base
  expect(merged.favicon).toBe("https://example.com/custom-favicon.ico"); // Đã override
  expect(merged.keywords).toEqual(["specific", "keyword"]); // Đã override
});

test("extendMetaOptions - keywords từ overrides sẽ ghi đè base", () => {
  const baseConfig: BaseMetaConfig = {
    keywords: ["base1", "base2", "common"],
  };

  const specificOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website" as const,
    keywords: ["specific1", "specific2"], // Ghi đè hoàn toàn, không merge
  };

  const merged = extendMetaOptions(baseConfig, specificOptions);

  // Keywords từ overrides sẽ ghi đè hoàn toàn
  expect(merged.keywords).toEqual(["specific1", "specific2"]);
  expect(merged.keywords).not.toContain("base1");
  expect(merged.keywords).not.toContain("base2");
});

test("extendMetaOptions - keywords kế thừa từ base nếu không có trong overrides", () => {
  const baseConfig: BaseMetaConfig = {
    keywords: ["base1", "base2"],
  };

  const specificOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website" as const,
    // Không khai báo keywords
  };

  const merged = extendMetaOptions(baseConfig, specificOptions);

  // Keywords sẽ được kế thừa từ base
  expect(merged.keywords).toEqual(["base1", "base2"]);
});

test("extendMetaOptions - với product type", () => {
  const baseConfig: BaseMetaConfig = {
    siteName: "My Shop",
    locale: "vi_VN",
    favicon: "https://example.com/favicon.ico",
  };

  const productOptions: MetaOptions = {
    title: "Product Name",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "My Shop", // Có thể kế thừa từ base hoặc override
    price: 100000,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand Name",
  };

  const merged = extendMetaOptions(baseConfig, productOptions);

  expect(merged.type).toBe("product");
  if (merged.type === "product") {
    expect(merged.price).toBe(100000);
    expect(merged.currency).toBe("VND");
    expect(merged.brand).toBe("Brand Name");
  }
  expect(merged.favicon).toBe("https://example.com/favicon.ico"); // Kế thừa từ base
});

test("extendMetaOptions - với article type", () => {
  const baseConfig: BaseMetaConfig = {
    siteName: "My Blog",
    locale: "en_US",
  };

  const articleOptions: MetaOptions = {
    title: "Article Title",
    description: "Article description",
    image: "https://example.com/article.jpg",
    url: "https://example.com/article",
    type: "article",
    siteName: "My Blog", // Kế thừa
    author: "John Doe", // Required cho article
    publishedDate: "2025-01-15T10:00:00Z",
  };

  const merged = extendMetaOptions(baseConfig, articleOptions);

  expect(merged.type).toBe("article");
  if (merged.type === "article") {
    expect(merged.author).toBe("John Doe");
    expect(merged.publishedDate).toBe("2025-01-15T10:00:00Z");
  }
  expect(merged.siteName).toBe("My Blog"); // Kế thừa từ base
  expect(merged.locale).toBe("en_US"); // Kế thừa từ base
});

test("extendMetaOptions - base config rỗng", () => {
  const baseConfig: BaseMetaConfig = {};

  const options: MetaOptions = {
    title: "Page Title",
    description: "Page description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "My Site",
  };

  const merged = extendMetaOptions(baseConfig, options);

  expect(merged.title).toBe("Page Title");
  expect(merged.siteName).toBe("My Site");
});
