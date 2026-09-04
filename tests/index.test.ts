import { test, expect } from "bun:test";
import {
  generateMetaTags,
  generateSchemaScripts,
  renderHead,
  extendMetaOptions,
  isProductOptions,
  isArticleOptions,
  isProfileOptions,
  SEOValidationError,
  type MetaOptions,
  type BaseMetaConfig,
  type SchemaScript,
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
  expect(schema.name).toBe("My Site");
  expect(schema.potentialAction).toBeUndefined();
});

test("generateSchemaScripts - SearchAction is opt-in", () => {
  const options: MetaOptions = {
    title: "My Website",
    description: "Welcome to my website",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const schemas = generateSchemaScripts(options, undefined, {
    searchUrlTemplate: "https://example.com/search?q={search_term_string}",
  });
  const schema = JSON.parse(schemas[0].content);
  expect(schema.potentialAction["@type"]).toBe("SearchAction");
  expect(schema.potentialAction.target).toContain("{search_term_string}");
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
    additionalProperties: [{ name: "Color", value: "Black" }],
  };

  const schemas = generateSchemaScripts(options);
  expect(schemas.length).toBe(1);

  const schema = JSON.parse(schemas[0].content);
  expect(schema["@type"]).toBe("Product");
  expect(schema.offers).toBeDefined();
  expect(schema.offers.price).toBe(100000);
  expect(schema.offers.priceCurrency).toBe("VND");
  expect(schema.offers.url).toBe("https://example.com/product");
  expect(schema.brand).toBeDefined();
  expect(schema.brand.name).toBe("Brand Name");
  expect(schema.sku).toBe("SKU123");
  expect(schema.additionalProperty[0]["@type"]).toBe("PropertyValue");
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
  expect(html).toContain(
    '<meta name="viewport" content="width=device-width, initial-scale=1">'
  );
  expect(html).not.toContain("maximum-scale");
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

test("generateMetaTags - requires a positive merchant product price", () => {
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
    "price must be greater than zero"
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

test("generateMetaTags - rejects an impossible calendar date", () => {
  const options: MetaOptions = {
    title: "Article",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "article",
    siteName: "My Blog",
    author: "Author",
    publishedDate: "2025-02-30",
  };

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - rejects non-finite product numbers", () => {
  const options: MetaOptions = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "product",
    siteName: "My Shop",
    price: Number.NaN,
    currency: "VND",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
  };

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateSchemaScripts - validates required fields without strict mode", () => {
  const options = {
    title: "Product",
    description: "Description",
    image: "https://example.com/image.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "My Shop",
  } as MetaOptions;

  expect(() => generateSchemaScripts(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - emits each advisory length warning once", () => {
  const originalWarn = console.warn;
  let warningCount = 0;
  console.warn = () => {
    warningCount += 1;
  };

  try {
    generateMetaTags({
      title: "x".repeat(61),
      description: "Description",
      image: "https://example.com/image.jpg",
      url: "https://example.com",
      type: "website",
      siteName: "My Site",
      validateLength: true,
    });
  } finally {
    console.warn = originalWarn;
  }

  expect(warningCount).toBe(1);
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
  expect(html).not.toContain("</script><script>");
  expect(html.match(/<script/gi)).toHaveLength(1);
  expect(html).toContain("\\u003ctags>");
});

test("renderHead - prevents script breakout in caller-provided JSON-LD", () => {
  const payload = "</script><script>alert(1)</script>";
  const schemas: SchemaScript[] = [
    {
      type: "application/ld+json",
      content: JSON.stringify({ "@context": "https://schema.org", name: payload }),
    },
  ];

  const html = renderHead([], schemas, "Safe title");
  expect(html).not.toContain(payload);
  expect(html.match(/<script/gi)).toHaveLength(1);
  expect(html).toContain("\\u003c/script>\\u003cscript>alert(1)\\u003c/script>");
});

test("generateSchemaScripts - serializes JSON-LD safely for direct embedding", () => {
  const payload = "</script><script>alert(1)</script>";
  const options: MetaOptions = {
    title: "My Website",
    description: payload,
    image: "https://example.com/image.jpg",
    url: "https://example.com",
    type: "website",
    siteName: "My Site",
  };

  const [schema] = generateSchemaScripts(options);
  expect(schema.content).not.toContain(payload);
  expect(schema.content).toContain("\\u003c/script>");
  expect(JSON.parse(schema.content).description).toBe(payload);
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
  const invalidSchemas: SchemaScript[] = [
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
  const baseConfig = {
    siteName: "My Website",
    locale: "vi_VN",
    favicon: "https://example.com/favicon.ico",
    themeColor: "#ffffff",
    fbAppId: "123456789",
    twitterCard: "summary_large_image",
    robots: "index, follow",
    canonical: true,
    keywords: ["keyword1", "keyword2"],
  } satisfies BaseMetaConfig;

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
  const baseConfig = {
    siteName: "Default Site",
    locale: "vi_VN",
    favicon: "https://example.com/default-favicon.ico",
    keywords: ["default", "keyword"],
  } satisfies BaseMetaConfig;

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
  const baseConfig = {
    siteName: "My Website",
    keywords: ["base1", "base2", "common"],
  } satisfies BaseMetaConfig;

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
  const baseConfig = {
    siteName: "My Website",
    keywords: ["base1", "base2"],
  } satisfies BaseMetaConfig;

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
  const baseConfig = {
    siteName: "My Shop",
    locale: "vi_VN",
    favicon: "https://example.com/favicon.ico",
  } satisfies BaseMetaConfig;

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
  const baseConfig = {
    siteName: "My Blog",
    locale: "en_US",
  } satisfies BaseMetaConfig;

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

test("extendMetaOptions - validates JavaScript callers at runtime", () => {
  expect(() =>
    extendMetaOptions(
      { siteName: "My Shop" },
      {
        title: "Incomplete product",
        description: "Description",
        image: "https://example.com/product.jpg",
        url: "https://example.com/product",
        type: "product",
      } as any
    )
  ).toThrow(SEOValidationError);
});

if (false) {
  extendMetaOptions(
    { siteName: "My Shop" },
    {
      title: "Incomplete product",
      description: "Description",
      image: "https://example.com/product.jpg",
      url: "https://example.com/product",
      // @ts-expect-error Product overrides must include all required product fields.
      type: "product",
    }
  );
}

test("generateMetaTags - emits complete player card metadata", () => {
  const tags = generateMetaTags({
    title: "Video",
    description: "Video description",
    image: "https://example.com/poster.jpg",
    imageAlt: "Video poster",
    url: "https://example.com/video",
    type: "website",
    siteName: "Video Site",
    twitterCard: "player",
    twitterPlayer: {
      url: "https://example.com/player",
      width: 1280,
      height: 720,
      stream: "https://example.com/video.mp4",
    },
  });

  const byName = (name: string) =>
    tags.find((tag) => "name" in tag && tag.name === name);
  expect(byName("twitter:player")).toBeDefined();
  expect(byName("twitter:player:width")).toEqual({
    name: "twitter:player:width",
    content: "1280",
  });
  expect(byName("twitter:player:height")).toEqual({
    name: "twitter:player:height",
    content: "720",
  });
  expect(byName("twitter:player:stream")).toBeDefined();
});

test("generateMetaTags - emits app card metadata", () => {
  const tags = generateMetaTags({
    title: "App",
    description: "App description",
    image: "https://example.com/app.jpg",
    url: "https://example.com/app",
    type: "website",
    siteName: "App Site",
    twitterCard: "app",
    twitterApp: {
      iphone: {
        id: "123456789",
        name: "Example App",
        url: "example://home",
      },
      googlePlay: { id: "com.example.app" },
    },
  });

  expect(
    tags.find(
      (tag) => "name" in tag && tag.name === "twitter:app:id:iphone"
    )
  ).toEqual({ name: "twitter:app:id:iphone", content: "123456789" });
  expect(
    tags.find(
      (tag) => "name" in tag && tag.name === "twitter:app:id:googleplay"
    )
  ).toEqual({
    name: "twitter:app:id:googleplay",
    content: "com.example.app",
  });
});

test("generateMetaTags - rejects incomplete advanced X Cards at runtime", () => {
  const options = {
    title: "Video",
    description: "Video description",
    image: "https://example.com/poster.jpg",
    url: "https://example.com/video",
    type: "website",
    siteName: "Video Site",
    twitterCard: "player",
  } as any;

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - emits article and image Open Graph metadata", () => {
  const tags = generateMetaTags({
    title: "Article",
    description: "Article description",
    image: "https://example.com/article.jpg",
    imageAlt: "Author presenting the article",
    url: "https://example.com/article",
    type: "article",
    siteName: "News",
    author: "Jane Doe",
    authorUrl: "https://example.com/authors/jane",
    publishedDate: "2026-01-01T10:00:00Z",
    modifiedDate: "2026-01-02T10:00:00Z",
  });

  const propertyContent = (property: string) =>
    tags.find((tag) => "property" in tag && tag.property === property);
  expect(propertyContent("og:image:alt")).toEqual({
    property: "og:image:alt",
    content: "Author presenting the article",
  });
  expect(propertyContent("article:published_time")).toBeDefined();
  expect(propertyContent("article:modified_time")).toBeDefined();
  expect(propertyContent("article:author")).toEqual({
    property: "article:author",
    content: "https://example.com/authors/jane",
  });
});

test("generateSchemaScripts - models profiles as ProfilePage with a Person", () => {
  const options: MetaOptions = {
    title: "John Doe - Developer",
    description: "Developer profile",
    image: "https://example.com/john.jpg",
    url: "https://example.com/john",
    type: "profile",
    siteName: "Example",
    name: "John Doe",
    firstName: "John",
    lastName: "Doe",
    username: "johndoe",
    jobTitle: "Developer",
    sameAs: ["https://github.com/johndoe"],
  };

  expect(isProfileOptions(options)).toBeTrue();
  const schema = JSON.parse(generateSchemaScripts(options)[0].content);
  expect(schema["@type"]).toBe("ProfilePage");
  expect(schema.name).toBe("John Doe - Developer");
  expect(schema.mainEntity["@type"]).toBe("Person");
  expect(schema.mainEntity.name).toBe("John Doe");
  expect(schema.mainEntity.givenName).toBe("John");
  expect(schema.mainEntity.sameAs).toEqual(["https://github.com/johndoe"]);
});

test("generateSchemaScripts - rejects malformed and unordered breadcrumbs as validation errors", () => {
  const options: MetaOptions = {
    title: "Page",
    description: "Description",
    image: "https://example.com/page.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "Example",
  };

  expect(() => generateSchemaScripts(options, [null] as any)).toThrow(
    SEOValidationError
  );
  expect(() =>
    generateSchemaScripts(options, [
      { position: 2, name: "Wrong", id: "https://example.com/wrong" },
    ])
  ).toThrow(SEOValidationError);
});

test("generateSchemaScripts - supports additional Schema.org product states", () => {
  const options: MetaOptions = {
    title: "Refurbished product",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "Shop",
    price: 100,
    currency: "USD",
    availability: "BackOrder",
    condition: "RefurbishedCondition",
    brand: "Brand",
  };

  const schema = JSON.parse(generateSchemaScripts(options)[0].content);
  expect(schema.offers.availability).toBe("https://schema.org/BackOrder");
  expect(schema.offers.itemCondition).toBe(
    "https://schema.org/RefurbishedCondition"
  );
});

test("generateSchemaScripts - aggregate review count must be positive", () => {
  const options = {
    title: "Product",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "Shop",
    price: 100,
    currency: "USD",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
    aggregateRating: { ratingValue: 5, reviewCount: 0 },
  } as MetaOptions;

  expect(() => generateSchemaScripts(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - rejects unknown currency codes", () => {
  const options = {
    title: "Product",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "Shop",
    price: 100,
    currency: "ZZZ",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
  } as MetaOptions;

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - rejects card metadata from a different card type", () => {
  const options = {
    title: "Page",
    description: "Description",
    image: "https://example.com/page.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "Example",
    twitterCard: "summary",
    twitterPlayer: {
      url: "https://example.com/player",
      width: 640,
      height: 360,
    },
  } as any;

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateMetaTags - validates malformed optional and custom fields", () => {
  const base = {
    title: "Page",
    description: "Description",
    image: "https://example.com/page.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "Example",
  } as const;

  expect(() =>
    generateMetaTags({ ...base, canonical: "yes" } as any)
  ).toThrow(SEOValidationError);
  expect(() =>
    generateMetaTags(base, { customTags: [{ name: "broken" }] as any })
  ).toThrow(SEOValidationError);
});

test("generateMetaTags - rejects empty optional article dates", () => {
  const options = {
    title: "Article",
    description: "Description",
    image: "https://example.com/article.jpg",
    url: "https://example.com/article",
    type: "article",
    siteName: "Example",
    author: "Jane Doe",
    publishedDate: "2026-01-01",
    modifiedDate: "",
  } as MetaOptions;

  expect(() => generateMetaTags(options)).toThrow(SEOValidationError);
});

test("generateSchemaScripts - separates homepage WebSite from inner WebPage", () => {
  const options: MetaOptions = {
    title: "About us",
    description: "About Example",
    image: "https://example.com/about.jpg",
    url: "https://example.com/about",
    siteUrl: "https://example.com/",
    type: "webpage",
    siteName: "Example",
    siteAlternateNames: ["EX", "example.com"],
  };

  const schema = JSON.parse(generateSchemaScripts(options, undefined, { strict: true })[0].content);
  expect(schema["@type"]).toBe("WebPage");
  expect(schema.isPartOf).toEqual({
    "@type": "WebSite",
    url: "https://example.com/",
    name: "Example",
    alternateName: ["EX", "example.com"],
  });

  const ogType = generateMetaTags(options).find(
    (tag) => "property" in tag && tag.property === "og:type"
  );
  expect(ogType).toEqual({ property: "og:type", content: "website" });
});

test("generateMetaTags - strict website mode rejects an inner-page URL", () => {
  const options = {
    title: "Page",
    description: "Description",
    image: "https://example.com/page.jpg",
    url: "https://example.com/page",
    type: "website",
    siteName: "Example",
  } as MetaOptions;

  expect(() => generateMetaTags(options, { strict: true })).toThrow(
    "use type webpage for inner pages"
  );
});

test("generateMetaTags - emits rich Open Graph images and hreflang links", () => {
  const options: MetaOptions = {
    title: "Localized page",
    description: "Description",
    image: "https://example.com/image-16x9.jpg",
    imageAlt: "Wide preview",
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
    url: "https://example.com/vi/page",
    siteUrl: "https://example.com/",
    type: "webpage",
    siteName: "Example",
    locale: "vi_VN",
    alternateLocales: ["en_US"],
    alternates: [
      { hreflang: "vi", href: "https://example.com/vi/page" },
      { hreflang: "en", href: "https://example.com/en/page" },
      { hreflang: "x-default", href: "https://example.com/page" },
    ],
  };

  const tags = generateMetaTags(options, { strict: true });
  expect(
    tags.filter((tag) => "property" in tag && tag.property === "og:image")
  ).toHaveLength(2);
  expect(tags).toContainEqual({
    property: "og:image:width",
    content: "1200",
  });
  expect(tags).toContainEqual({
    property: "og:locale:alternate",
    content: "en_US",
  });

  const html = renderHead(tags, [], options.title);
  expect(html).toContain(
    '<link rel="alternate" href="https://example.com/en/page" hreflang="en">'
  );

  const schema = JSON.parse(generateSchemaScripts(options)[0].content);
  expect(schema.image).toHaveLength(2);
  expect(schema.image[0]["@type"]).toBe("ImageObject");
});

test("generateSchemaScripts - enforces Google breadcrumb shape", () => {
  const options: MetaOptions = {
    title: "Product",
    description: "Description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    siteUrl: "https://example.com/",
    type: "webpage",
    siteName: "Example",
  };

  expect(() =>
    generateSchemaScripts(options, [
      { position: 1, name: "Home", id: "https://example.com/" },
    ])
  ).toThrow("at least 2 items");

  const schemas = generateSchemaScripts(options, [
    { position: 1, name: "Home", id: "https://example.com/" },
    { position: 2, name: "Product" },
  ]);
  const breadcrumb = JSON.parse(schemas[0].content);
  expect(breadcrumb.itemListElement[1]).toEqual({
    "@type": "ListItem",
    position: 2,
    name: "Product",
  });
});

test("generateSchemaScripts - emits current merchant shipping and return fields", () => {
  const options: MetaOptions = {
    title: "Product",
    description: "Product description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "Shop",
    price: 39.99,
    currency: "USD",
    priceValidUntil: "2027-12-31",
    availability: "InStock",
    condition: "NewCondition",
    brand: "Brand",
    gtin: "00012345600012",
    shippingDetails: [
      {
        country: "US",
        region: ["NY", "CA"],
        rate: 0,
        handlingTime: { minDays: 0, maxDays: 1 },
        transitTime: { minDays: 1, maxDays: 5 },
      },
    ],
    merchantReturnPolicy: {
      applicableCountry: "US",
      returnPolicyCategory: "MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 30,
      returnMethod: ["ReturnByMail", "ReturnInStore"],
      returnFees: "ReturnShippingFees",
      returnShippingFeesAmount: { value: 4.99 },
    },
  };

  const schema = JSON.parse(generateSchemaScripts(options)[0].content);
  expect(schema.gtin14).toBe("00012345600012");
  expect(schema.offers.priceValidUntil).toBe("2027-12-31");
  expect(schema.offers.shippingDetails[0].deliveryTime.handlingTime.minValue).toBe(0);
  expect(
    schema.offers.hasMerchantReturnPolicy.returnShippingFeesAmount
  ).toEqual({ "@type": "MonetaryAmount", value: 4.99, currency: "USD" });
});

test("generateSchemaScripts - emits article subtype and ProfilePage recommendations", () => {
  const article: MetaOptions = {
    title: "News",
    description: "News description",
    image: "https://example.com/news.jpg",
    url: "https://example.com/news",
    type: "article",
    siteName: "Example News",
    author: "Jane Doe",
    publishedDate: "2026-09-04T08:00:00+07:00",
    articleType: "NewsArticle",
    publisherLogo: "https://example.com/logo.png",
    articleSection: "Technology",
    articleTags: ["AI", "SEO"],
  };
  const articleSchema = JSON.parse(generateSchemaScripts(article)[0].content);
  expect(articleSchema["@type"]).toBe("NewsArticle");
  expect(articleSchema.publisher.logo.url).toBe("https://example.com/logo.png");
  expect(generateMetaTags(article)).toContainEqual({
    property: "article:section",
    content: "Technology",
  });

  const profile: MetaOptions = {
    title: "Jane Doe",
    description: "Software engineer",
    image: "https://example.com/jane.jpg",
    url: "https://example.com/jane",
    type: "profile",
    siteName: "Example",
    name: "Jane Doe",
    identifier: "person-123",
    dateCreated: "2024-01-01",
    dateModified: "2026-09-04",
  };
  const profileSchema = JSON.parse(generateSchemaScripts(profile)[0].content);
  expect(profileSchema.dateCreated).toBe("2024-01-01");
  expect(profileSchema.mainEntity.description).toBe("Software engineer");
  expect(profileSchema.mainEntity.identifier).toBe("person-123");
});

test("generateSchemaScripts - rejects merchant values unsupported by Google", () => {
  const invalidCondition = {
    title: "Product",
    description: "Description",
    image: "https://example.com/product.jpg",
    url: "https://example.com/product",
    type: "product",
    siteName: "Shop",
    price: 10,
    currency: "USD",
    availability: "InStock",
    condition: "DamagedCondition",
    brand: "Brand",
  } as any;
  expect(() => generateSchemaScripts(invalidCondition)).toThrow(
    "product.condition must be one of"
  );

  expect(() =>
    generateSchemaScripts({
      ...invalidCondition,
      condition: "NewCondition",
      gtin: "00012345600013",
    })
  ).toThrow("invalid check digit");

  expect(() =>
    generateSchemaScripts({
      ...invalidCondition,
      condition: "NewCondition",
      price: 0,
    })
  ).toThrow("greater than zero");
});

if (false) {
  extendMetaOptions(
    { siteName: "Example" },
    // @ts-expect-error WebPage config must provide siteUrl in base or overrides.
    {
      title: "Inner page",
      description: "Description",
      image: "https://example.com/page.jpg",
      url: "https://example.com/page",
      type: "webpage",
    }
  );

  // @ts-expect-error Player cards require twitterPlayer metadata.
  const incompletePlayer: MetaOptions = {
    title: "Video",
    description: "Description",
    image: "https://example.com/video.jpg",
    url: "https://example.com/video",
    type: "website",
    siteName: "Example",
    twitterCard: "player",
  };
  void incompletePlayer;

  // @ts-expect-error Profiles require a distinct person name.
  const incompleteProfile: MetaOptions = {
    title: "Profile title",
    description: "Description",
    image: "https://example.com/profile.jpg",
    url: "https://example.com/profile",
    type: "profile",
    siteName: "Example",
  };
  void incompleteProfile;

  extendMetaOptions(
    { siteName: "Example" },
    {
      title: "Video",
      description: "Description",
      image: "https://example.com/video.jpg",
      url: "https://example.com/video",
      // @ts-expect-error extendMetaOptions also requires Player Card metadata.
      type: "website",
      twitterCard: "player",
    }
  );
}
