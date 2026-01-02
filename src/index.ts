// Định nghĩa các type linh hoạt để bao quát nhiều trường hợp (website, article, product, profile)
// Sử dụng union types và optional fields để dự phòng hết các tình huống

// ============================================================================
// Error Classes
// ============================================================================

export class SEOValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SEOValidationError";
  }
}

export class SEOSchemaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SEOSchemaError";
  }
}

// ============================================================================
// Type Guards
// ============================================================================

export function isProductOptions(
  options: MetaOptions
): options is BaseMetaOptions & { type: "product" } & ProductOptions {
  return options.type === "product";
}

export function isArticleOptions(
  options: MetaOptions
): options is BaseMetaOptions & { type: "article" } & ArticleOptions {
  return options.type === "article";
}

// ============================================================================
// Validation Utilities
// ============================================================================

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidISO8601Date(dateString: string): boolean {
  const iso8601Regex =
    /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?(Z|[+-]\d{2}:\d{2})?)?$/;
  return iso8601Regex.test(dateString);
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function validateBaseOptions(options: BaseMetaOptions, strict = false): void {
  if (!options.title || options.title.trim().length === 0) {
    throw new SEOValidationError("title is required and cannot be empty");
  }

  if (!options.description || options.description.trim().length === 0) {
    throw new SEOValidationError(
      "description is required and cannot be empty"
    );
  }

  if (!options.image || options.image.trim().length === 0) {
    throw new SEOValidationError("image is required and cannot be empty");
  }

  if (!options.url || options.url.trim().length === 0) {
    throw new SEOValidationError("url is required and cannot be empty");
  }

  if (!options.siteName || options.siteName.trim().length === 0) {
    throw new SEOValidationError("siteName is required and cannot be empty");
  }

  if (strict) {
    if (options.title.length > 60) {
      throw new SEOValidationError(
        `title is too long (${options.title.length} chars). Recommended: <60 chars`
      );
    }

    if (options.description.length > 160) {
      throw new SEOValidationError(
        `description is too long (${options.description.length} chars). Recommended: <160 chars`
      );
    }

    if (!isValidUrl(options.url)) {
      throw new SEOValidationError(`url is not a valid URL: ${options.url}`);
    }

    if (!isValidUrl(options.image)) {
      throw new SEOValidationError(`image is not a valid URL: ${options.image}`);
    }
  } else {
    // Warning mode
    if (options.validateLength) {
      if (options.title.length > 60) {
        console.warn(
          `[leaf-seo] Title quá dài (${options.title.length} chars), có thể bị cắt trên SERP. Khuyến nghị: <60 chars`
        );
      }
      if (options.description.length > 160) {
        console.warn(
          `[leaf-seo] Description quá dài (${options.description.length} chars), khuyến nghị <160 chars`
        );
      }
    }
  }
}

function validateProductOptions(
  options: BaseMetaOptions & { type: "product" } & ProductOptions
): void {
  if (typeof options.price !== "number" || options.price < 0) {
    throw new SEOValidationError(
      "product.price must be a non-negative number"
    );
  }

  if (!options.currency || options.currency.trim().length === 0) {
    throw new SEOValidationError("product.currency is required");
  }

  if (!options.brand || options.brand.trim().length === 0) {
    throw new SEOValidationError("product.brand is required");
  }

  if (
    !["InStock", "OutOfStock", "PreOrder"].includes(options.availability)
  ) {
    throw new SEOValidationError(
      `product.availability must be one of: InStock, OutOfStock, PreOrder. Got: ${options.availability}`
    );
  }

  if (
    !["NewCondition", "UsedCondition"].includes(options.condition)
  ) {
    throw new SEOValidationError(
      `product.condition must be one of: NewCondition, UsedCondition. Got: ${options.condition}`
    );
  }

  if (options.reviews) {
    for (const review of options.reviews) {
      if (!review.author || review.author.trim().length === 0) {
        throw new SEOValidationError(
          "product.reviews[].author is required and cannot be empty"
        );
      }
      if (
        typeof review.rating !== "number" ||
        review.rating < 1 ||
        review.rating > 5
      ) {
        throw new SEOValidationError(
          `product.reviews[].rating must be between 1 and 5. Got: ${review.rating}`
        );
      }
    }
  }

  if (options.aggregateRating) {
    if (
      typeof options.aggregateRating.ratingValue !== "number" ||
      options.aggregateRating.ratingValue < 1 ||
      options.aggregateRating.ratingValue > 5
    ) {
      throw new SEOValidationError(
        `product.aggregateRating.ratingValue must be between 1 and 5. Got: ${options.aggregateRating.ratingValue}`
      );
    }
    if (
      typeof options.aggregateRating.reviewCount !== "number" ||
      options.aggregateRating.reviewCount < 0
    ) {
      throw new SEOValidationError(
        `product.aggregateRating.reviewCount must be a non-negative number. Got: ${options.aggregateRating.reviewCount}`
      );
    }
  }
}

function validateArticleOptions(
  options: BaseMetaOptions & { type: "article" } & ArticleOptions
): void {
  if (!options.author || options.author.trim().length === 0) {
    throw new SEOValidationError("article.author is required and cannot be empty");
  }

  if (!options.publishedDate || options.publishedDate.trim().length === 0) {
    throw new SEOValidationError(
      "article.publishedDate is required and cannot be empty"
    );
  }

  if (!isValidISO8601Date(options.publishedDate)) {
    throw new SEOValidationError(
      `article.publishedDate must be a valid ISO 8601 date. Got: ${options.publishedDate}`
    );
  }

  if (
    options.modifiedDate &&
    !isValidISO8601Date(options.modifiedDate)
  ) {
    throw new SEOValidationError(
      `article.modifiedDate must be a valid ISO 8601 date. Got: ${options.modifiedDate}`
    );
  }
}

export type BaseMetaOptions = {
  title: string; // Tiêu đề trang (bắt buộc, nên <60 chars / 580 pixels)
  description: string; // Meta description (bắt buộc, khuyến nghị 150-160 chars)
  image: string; // URL hình ảnh đại diện (tuyệt đối, kích thước >=1200x630)
  url: string; // URL chuẩn (canonical)
  siteName: string; // og:site_name
  keywords?: string[]; // Tùy chọn, join bằng comma
  locale?: string; // og:locale, mặc định vi_VN
  twitterCard?: "summary" | "summary_large_image" | "app" | "player"; // Loại Twitter card
  fbAppId?: string; // fb:app_id cho Facebook integration
  robots?: string; // robots content, mặc định 'index, follow'
  themeColor?: string; // Meta theme-color cho browser UI
  favicon?: string; // URL favicon (mặc định nếu có)
  canonical?: boolean; // Có thêm <link rel="canonical"> không? Mặc định true
  // Thêm cho PWA/mobile
  appleTouchIcon?: string; // Icon cho iOS
  // Validation options (dự phòng trường hợp quá dài)
  validateLength?: boolean; // Nếu true, console.warn nếu title/description quá dài
};

export type ProductOptions = {
  price: number; // Giá sản phẩm (VND hoặc currency)
  currency: string; // 'VND'
  availability: "InStock" | "OutOfStock" | "PreOrder"; // schema availability
  condition: "NewCondition" | "UsedCondition"; // schema itemCondition
  brand: string; // Thương hiệu
  sku?: string; // SKU
  mpn?: string; // MPN
  additionalProperties?: { name: string; value: string }[]; // Thông số kỹ thuật
  reviews?: { author: string; rating: number }[]; // Đánh giá mẫu
  aggregateRating?: { ratingValue: number; reviewCount: number }; // Tổng đánh giá
};

export type ArticleOptions = {
  author: string; // Tác giả
  publishedDate: string; // ISO date
  modifiedDate?: string; // ISO date
};

// Discriminated union type để TypeScript có thể narrow đúng
export type MetaOptions =
  | (BaseMetaOptions & { type: "website" })
  | (BaseMetaOptions & { type: "profile" })
  | (BaseMetaOptions & { type: "product" } & ProductOptions)
  | (BaseMetaOptions & { type: "article" } & ArticleOptions);

export type MetaTag =
  | { name: string; content: string }
  | { property: string; content: string }
  | { charset?: string }
  | { httpEquiv?: string; name?: string; content: string }
  | { rel: string; href: string }; // Cho link tags

export type SchemaScript = {
  type: "application/ld+json";
  content: string; // JSON string
};

export type BreadcrumbItem = {
  position: number;
  name: string;
  id: string;
};

// Base config để kế thừa - chỉ chứa các field optional và common
export type BaseMetaConfig = Partial<
  Pick<
    BaseMetaOptions,
    | "siteName"
    | "keywords"
    | "locale"
    | "twitterCard"
    | "fbAppId"
    | "robots"
    | "themeColor"
    | "favicon"
    | "canonical"
    | "appleTouchIcon"
    | "validateLength"
  >
>;

// Utility function để merge base config với options cụ thể
// Hỗ trợ kế thừa các giá trị chung và override khi cần
export function extendMetaOptions<T extends MetaOptions>(
  base: BaseMetaConfig,
  overrides: Partial<Omit<T, "type">> & Pick<T, "type"> & { title: string; description: string; image: string; url: string }
): T {
  // Keywords: nếu overrides có thì dùng overrides (ghi đè), không thì merge từ base
  // Nếu muốn merge, có thể sử dụng một option riêng hoặc function riêng
  let keywords: string[] | undefined;
  if (overrides.keywords !== undefined) {
    // Nếu overrides có keywords, ghi đè hoàn toàn
    keywords = overrides.keywords;
  } else {
    // Nếu không có trong overrides, kế thừa từ base
    keywords = base.keywords;
  }

  // Merge tất cả các field khác, overrides sẽ ghi đè base
  return {
    ...base,
    ...overrides,
    keywords,
  } as T;
}

// Hàm chính generateMetaTags: Trả về mảng MetaTag[]
export function generateMetaTags(
  options: MetaOptions,
  config?: { strict?: boolean; customTags?: MetaTag[] }
): MetaTag[] {
  try {
    // Validate options
    validateBaseOptions(options, config?.strict || false);

    if (isProductOptions(options)) {
      validateProductOptions(options);
    } else if (isArticleOptions(options)) {
      validateArticleOptions(options);
    }
  const {
    title,
    description,
    image,
    url,
    type,
    siteName,
    keywords = [],
    locale = "vi_VN",
    twitterCard = "summary_large_image",
    fbAppId,
    robots = "index, follow",
    themeColor,
    favicon = "/favicon.ico",
    canonical = true,
    appleTouchIcon,
    validateLength = false,
  } = options;

  // Validation warnings (nếu không strict mode)
  if (!config?.strict && validateLength) {
    if (title.length > 60)
      console.warn(
        `[leaf-seo] Title quá dài (${title.length} chars), có thể bị cắt trên SERP. Khuyến nghị: <60 chars`
      );
    if (description.length > 160)
      console.warn(
        `[leaf-seo] Description quá dài (${description.length} chars), khuyến nghị <160 chars`
      );
  }

  const tags: MetaTag[] = [];

  // 1. Basic meta
  tags.push({ charset: "utf-8" });
  tags.push({
    name: "viewport",
    content: "width=device-width, initial-scale=1, maximum-scale=1",
  });
  tags.push({ name: "description", content: description });
  if (keywords.length > 0)
    tags.push({ name: "keywords", content: keywords.join(", ") });
  tags.push({ name: "robots", content: robots });
  tags.push({ name: "url", content: url }); // Meta tùy chỉnh

  if (themeColor) tags.push({ name: "theme-color", content: themeColor });

  // 2. Link tags
  if (canonical) tags.push({ rel: "canonical", href: url });
  tags.push({ rel: "icon", href: favicon /* type: 'image/x-icon' */ });
  if (appleTouchIcon)
    tags.push({ rel: "apple-touch-icon", href: appleTouchIcon });

  // 3. Open Graph
  tags.push({ property: "og:title", content: title });
  tags.push({ property: "og:description", content: description });
  tags.push({ property: "og:image", content: image });
  tags.push({ property: "og:url", content: url });
  tags.push({ property: "og:type", content: type });
  tags.push({ property: "og:site_name", content: siteName });
  tags.push({ property: "og:locale", content: locale });
  if (fbAppId) tags.push({ property: "fb:app_id", content: fbAppId });

  // 4. Twitter Cards
  tags.push({ name: "twitter:card", content: twitterCard });
  tags.push({ name: "twitter:title", content: title });
  tags.push({ name: "twitter:description", content: description });
  tags.push({ name: "twitter:image", content: image });
  tags.push({ name: "twitter:image:alt", content: title });

  // Thêm custom tags nếu có
  if (config?.customTags && config.customTags.length > 0) {
    tags.push(...config.customTags);
  }

  return tags;
  } catch (error) {
    if (error instanceof SEOValidationError) {
      throw error;
    }
    throw new SEOValidationError(
      `Failed to generate meta tags: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

// Hàm bổ sung: generateSchemaScripts - Trả về mảng script JSON-LD dựa trên type
// Bao quát các trường hợp schema phổ biến (Breadcrumb, Product, Article, Website)
export function generateSchemaScripts(
  options: MetaOptions,
  breadcrumbItems?: BreadcrumbItem[],
  config?: { strict?: boolean }
): SchemaScript[] {
  try {
    // Validate options nếu strict mode
    if (config?.strict) {
      validateBaseOptions(options, true);
      if (isProductOptions(options)) {
        validateProductOptions(options);
      } else if (isArticleOptions(options)) {
        validateArticleOptions(options);
      }
    }
  const schemas: SchemaScript[] = [];

  // BreadcrumbList (tùy chọn, nếu truyền breadcrumbItems)
  if (breadcrumbItems && breadcrumbItems.length > 0) {
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbItems.map((item) => ({
        "@type": "ListItem",
        position: item.position,
        item: { "@id": item.id, name: item.name },
      })),
    };
    schemas.push({
      type: "application/ld+json",
      content: JSON.stringify(breadcrumbSchema),
    });
  }

  // Schema chính dựa trên type
  let mainSchema: any = {
    "@context": "https://schema.org",
    "@type": options.type.charAt(0).toUpperCase() + options.type.slice(1), // Capitalize type
    name: options.title,
    description: options.description,
    image: options.image,
    url: options.url,
  };

  switch (options.type) {
    case "product":
      if (!isProductOptions(options)) {
        throw new SEOSchemaError(
          "Invalid product options. Missing required product fields."
        );
      }
      const productOpts = options;
      mainSchema = {
        ...mainSchema,
        "@type": "Product",
        offers: {
          "@type": "Offer",
          priceCurrency: productOpts.currency,
          price: productOpts.price,
          availability: `https://schema.org/${productOpts.availability}`,
          itemCondition: `https://schema.org/${productOpts.condition}`,
          seller: { "@type": "Organization", name: options.siteName },
        },
        brand: { "@type": "Brand", name: productOpts.brand },
        sku: productOpts.sku,
        mpn: productOpts.mpn,
        additionalProperty: productOpts.additionalProperties,
      };
      if (productOpts.reviews) {
        mainSchema.review = productOpts.reviews.map((review) => ({
          "@type": "Review",
          reviewRating: {
            "@type": "Rating",
            ratingValue: review.rating,
            bestRating: 5,
          },
          author: { "@type": "Person", name: review.author },
        }));
      }
      if (productOpts.aggregateRating) {
        mainSchema.aggregateRating = {
          "@type": "AggregateRating",
          ratingValue: productOpts.aggregateRating.ratingValue,
          reviewCount: productOpts.aggregateRating.reviewCount,
        };
      }
      break;

    case "article":
      if (!isArticleOptions(options)) {
        throw new SEOSchemaError(
          "Invalid article options. Missing required article fields."
        );
      }
      const articleOpts = options;
      mainSchema = {
        ...mainSchema,
        "@type": "Article",
        author: { "@type": "Person", name: articleOpts.author },
        datePublished: articleOpts.publishedDate,
        dateModified: articleOpts.modifiedDate || articleOpts.publishedDate,
      };
      break;

    case "website":
      // Thêm searchAction nếu cần cho Sitelinks Searchbox
      mainSchema = {
        ...mainSchema,
        "@type": "WebSite",
        potentialAction: {
          "@type": "SearchAction",
          target: `${options.url}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      };
      break;

    case "profile":
      // Giả sử Person profile
      mainSchema = {
        ...mainSchema,
        "@type": "Person",
        // Có thể thêm jobTitle, worksFor, v.v. nếu mở rộng options
      };
      break;
  }

  schemas.push({
    type: "application/ld+json",
    content: JSON.stringify(mainSchema),
  });

  return schemas;
  } catch (error) {
    if (error instanceof SEOSchemaError || error instanceof SEOValidationError) {
      throw error;
    }
    // Handle JSON.stringify errors
    if (error instanceof TypeError && error.message.includes("JSON")) {
      throw new SEOSchemaError(
        `Failed to stringify schema: ${error.message}`
      );
    }
    throw new SEOSchemaError(
      `Failed to generate schema scripts: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

// Để render HTML thực tế (dự phòng trường hợp cần export sang string)
export function renderHead(
  metaTags: MetaTag[],
  schemaScripts: SchemaScript[],
  title: string,
  config?: { escapeHtml?: boolean }
): string {
  const shouldEscape = config?.escapeHtml !== false; // Default true for security

  try {
    // Escape title để tránh XSS
    const safeTitle = shouldEscape ? escapeHtml(title) : title;

    let html = `<title>${safeTitle}</title>\n`;

    metaTags.forEach((tag) => {
      if ("charset" in tag && tag.charset) {
        html += `<meta charset="${tag.charset}">\n`;
      } else if ("rel" in tag && tag.rel && "href" in tag) {
        // Escape href để tránh XSS trong URLs
        const safeHref = shouldEscape ? escapeHtml(tag.href) : tag.href;
        html += `<link rel="${escapeHtml(tag.rel)}" href="${safeHref}">\n`;
      } else if ("property" in tag && tag.property) {
        // Escape property và content
        const safeProperty = shouldEscape ? escapeHtml(tag.property) : tag.property;
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        html += `<meta property="${safeProperty}" content="${safeContent}">\n`;
      } else if ("name" in tag && tag.name && "content" in tag) {
        // Escape name và content
        const safeName = shouldEscape ? escapeHtml(tag.name) : tag.name;
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        html += `<meta name="${safeName}" content="${safeContent}">\n`;
      } else if ("httpEquiv" in tag) {
        // Handle httpEquiv
        const safeHttpEquiv = shouldEscape
          ? escapeHtml(tag.httpEquiv || "")
          : tag.httpEquiv || "";
        const safeName = tag.name ? (shouldEscape ? escapeHtml(tag.name) : tag.name) : "";
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        const attr = tag.httpEquiv ? `http-equiv="${safeHttpEquiv}"` : `name="${safeName}"`;
        html += `<meta ${attr} content="${safeContent}">\n`;
      }
    });

    schemaScripts.forEach((script) => {
      // Schema scripts đã là JSON string, không cần escape nhưng cần validate
      try {
        JSON.parse(script.content); // Validate JSON
        html += `<script type="${script.type}">${script.content}</script>\n`;
      } catch (error) {
        console.warn(
          `[leaf-seo] Invalid JSON in schema script, skipping: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });

    return html;
  } catch (error) {
    throw new Error(
      `Failed to render head HTML: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
