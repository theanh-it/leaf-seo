// Định nghĩa type cho homepage, trang con, article, product và profile.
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

export function isProfileOptions(
  options: MetaOptions
): options is BaseMetaOptions & { type: "profile" } & ProfileOptions {
  return options.type === "profile";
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

function normalizeComparableUrl(url: string): string | undefined {
  if (!isValidUrl(url)) return undefined;
  const parsed = new URL(url);
  parsed.hash = "";
  const normalizedPath = parsed.pathname.replace(/\/+$/, "") || "/";
  parsed.pathname = normalizedPath;
  return parsed.toString();
}

function isDomainRootUrl(url: string): boolean {
  if (!isValidUrl(url)) return false;
  const parsed = new URL(url);
  return parsed.pathname === "/" && parsed.search === "" && parsed.hash === "";
}

function isValidISO8601Date(dateString: string): boolean {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/.exec(
      dateString
    );

  if (!match) return false;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, zone] =
    match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]) {
    return false;
  }

  if (hourText === undefined) return true;

  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  if (hour > 23 || minute > 59 || second > 59 || !zone) return false;

  if (zone !== "Z") {
    const [offsetHourText, offsetMinuteText] = zone.slice(1).split(":");
    const offsetHour = Number(offsetHourText);
    const offsetMinute = Number(offsetMinuteText);
    if (
      offsetHour > 14 ||
      offsetMinute > 59 ||
      (offsetHour === 14 && offsetMinute !== 0)
    ) {
      return false;
    }
  }

  return true;
}

function hasValidGtinCheckDigit(gtin: string): boolean {
  const digits = [...gtin].map(Number);
  const checkDigit = digits.pop();
  if (checkDigit === undefined) return false;

  let sum = 0;
  let multiplier = 3;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    sum += digits[index] * multiplier;
    multiplier = multiplier === 3 ? 1 : 3;
  }
  return (10 - (sum % 10)) % 10 === checkDigit;
}

const PRODUCT_AVAILABILITIES = [
  "BackOrder",
  "Discontinued",
  "InStock",
  "InStoreOnly",
  "LimitedAvailability",
  "OnlineOnly",
  "OutOfStock",
  "PreOrder",
  "PreSale",
  "SoldOut",
] as const;

const PRODUCT_CONDITIONS = [
  "NewCondition",
  "RefurbishedCondition",
  "UsedCondition",
] as const;

const RETURN_POLICY_CATEGORIES = [
  "MerchantReturnFiniteReturnWindow",
  "MerchantReturnNotPermitted",
  "MerchantReturnUnlimitedWindow",
] as const;

const RETURN_METHODS = [
  "ReturnAtKiosk",
  "ReturnByMail",
  "ReturnInStore",
] as const;

const RETURN_FEES = [
  "FreeReturn",
  "ReturnFeesCustomerResponsibility",
  "ReturnShippingFees",
] as const;

const SUPPORTED_CURRENCIES = new Set(Intl.supportedValuesOf("currency"));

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

function escapeJsonForHtmlScript(json: string): string {
  return json
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function serializeSchema(value: unknown): string {
  let json: string | undefined;
  try {
    json = JSON.stringify(value);
  } catch (error) {
    throw new SEOSchemaError(
      `Schema cannot be serialized to JSON: ${error instanceof Error ? error.message : String(error)}`
    );
  }
  if (json === undefined) {
    throw new SEOSchemaError("Schema cannot be serialized to JSON");
  }
  return escapeJsonForHtmlScript(json);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateOptionalString(value: unknown, field: string): void {
  if (value !== undefined && !isNonEmptyString(value)) {
    throw new SEOValidationError(`${field} must be a non-empty string`);
  }
}

function validatePositiveInteger(value: unknown, field: string): void {
  if (value !== undefined && (!Number.isInteger(value) || Number(value) < 1)) {
    throw new SEOValidationError(`${field} must be a positive integer`);
  }
}

function validateNonNegativeInteger(value: unknown, field: string): void {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    throw new SEOValidationError(`${field} must be a non-negative integer`);
  }
}

function validateNonNegativeNumber(value: unknown, field: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new SEOValidationError(`${field} must be a non-negative number`);
  }
}

function validateImageMetadata(
  image: unknown,
  field: string,
  strict: boolean
): void {
  if (!isRecord(image)) {
    throw new SEOValidationError(`${field} must be an object`);
  }
  if (!isNonEmptyString(image.url)) {
    throw new SEOValidationError(`${field}.url is required and cannot be empty`);
  }
  if (strict && !isValidUrl(image.url)) {
    throw new SEOValidationError(`${field}.url is not a valid HTTP(S) URL`);
  }
  validateOptionalString(image.alt, `${field}.alt`);
  validatePositiveInteger(image.width, `${field}.width`);
  validatePositiveInteger(image.height, `${field}.height`);
  validateOptionalString(image.type, `${field}.type`);
  if (
    image.type !== undefined &&
    !/^image\/[a-z0-9.+-]+$/i.test(String(image.type))
  ) {
    throw new SEOValidationError(`${field}.type must be an image MIME type`);
  }
}

function validateXAppPlatform(value: unknown, field: string): void {
  if (!isRecord(value)) {
    throw new SEOValidationError(`${field} must be an object`);
  }
  if (!isNonEmptyString(value.id)) {
    throw new SEOValidationError(`${field}.id is required and cannot be empty`);
  }
  validateOptionalString(value.name, `${field}.name`);
  validateOptionalString(value.url, `${field}.url`);
}

function validateXCardOptions(options: BaseMetaOptions): void {
  const card = options.twitterCard ?? "summary_large_image";
  if (!["summary", "summary_large_image", "app", "player"].includes(card)) {
    throw new SEOValidationError(`twitterCard is not supported: ${String(card)}`);
  }

  validateOptionalString(options.twitterSite, "twitterSite");
  validateOptionalString(options.twitterCreator, "twitterCreator");

  if (
    (card === "summary" || card === "summary_large_image") &&
    (options.twitterPlayer !== undefined || options.twitterApp !== undefined)
  ) {
    throw new SEOValidationError(
      "summary X Cards cannot include twitterPlayer or twitterApp"
    );
  }

  if (card === "player") {
    const player = options.twitterPlayer;
    if (!isRecord(player)) {
      throw new SEOValidationError(
        "twitterPlayer is required when twitterCard is player"
      );
    }
    if (!isNonEmptyString(player.url) || !isValidUrl(player.url)) {
      throw new SEOValidationError(
        "twitterPlayer.url must be an absolute HTTP(S) URL"
      );
    }
    if (!player.url.startsWith("https://")) {
      throw new SEOValidationError("twitterPlayer.url must use HTTPS");
    }
    if (
      typeof player.width !== "number" ||
      !Number.isInteger(player.width) ||
      player.width < 1
    ) {
      throw new SEOValidationError(
        "twitterPlayer.width must be a positive integer"
      );
    }
    if (
      typeof player.height !== "number" ||
      !Number.isInteger(player.height) ||
      player.height < 1
    ) {
      throw new SEOValidationError(
        "twitterPlayer.height must be a positive integer"
      );
    }
    validateOptionalString(player.stream, "twitterPlayer.stream");
    if (player.stream && !isValidUrl(player.stream)) {
      throw new SEOValidationError(
        "twitterPlayer.stream must be an absolute HTTP(S) URL"
      );
    }
    if (options.twitterApp !== undefined) {
      throw new SEOValidationError(
        "player X Cards cannot include twitterApp"
      );
    }
  }

  if (card === "app") {
    const app = options.twitterApp;
    if (!isRecord(app)) {
      throw new SEOValidationError(
        "twitterApp is required when twitterCard is app"
      );
    }

    const platforms = ["iphone", "ipad", "googlePlay"] as const;
    const configuredPlatforms = platforms.filter(
      (platform) => app[platform] !== undefined
    );
    if (configuredPlatforms.length === 0) {
      throw new SEOValidationError(
        "twitterApp requires at least one platform configuration"
      );
    }
    for (const platform of configuredPlatforms) {
      validateXAppPlatform(app[platform], `twitterApp.${platform}`);
    }
    if (options.twitterPlayer !== undefined) {
      throw new SEOValidationError(
        "app X Cards cannot include twitterPlayer"
      );
    }
  }
}

function validateBaseOptions(options: BaseMetaOptions, strict = false): void {
  if (!isNonEmptyString(options.title)) {
    throw new SEOValidationError("title is required and cannot be empty");
  }

  if (!isNonEmptyString(options.description)) {
    throw new SEOValidationError(
      "description is required and cannot be empty"
    );
  }

  if (!isNonEmptyString(options.image)) {
    throw new SEOValidationError("image is required and cannot be empty");
  }

  if (!isNonEmptyString(options.url)) {
    throw new SEOValidationError("url is required and cannot be empty");
  }

  if (!isNonEmptyString(options.siteName)) {
    throw new SEOValidationError("siteName is required and cannot be empty");
  }

  validateOptionalString(options.imageAlt, "imageAlt");
  validatePositiveInteger(options.imageWidth, "imageWidth");
  validatePositiveInteger(options.imageHeight, "imageHeight");
  validateOptionalString(options.imageType, "imageType");
  if (
    options.imageType !== undefined &&
    !/^image\/[a-z0-9.+-]+$/i.test(options.imageType)
  ) {
    throw new SEOValidationError("imageType must be an image MIME type");
  }
  validateOptionalString(options.locale, "locale");
  validateOptionalString(options.fbAppId, "fbAppId");
  validateOptionalString(options.robots, "robots");
  validateOptionalString(options.themeColor, "themeColor");
  validateOptionalString(options.favicon, "favicon");
  validateOptionalString(options.appleTouchIcon, "appleTouchIcon");
  validateOptionalString(options.siteUrl, "siteUrl");

  if (options.additionalImages !== undefined) {
    if (!Array.isArray(options.additionalImages)) {
      throw new SEOValidationError("additionalImages must be an array");
    }
    for (const [index, image] of options.additionalImages.entries()) {
      validateImageMetadata(image, `additionalImages[${index}]`, strict);
    }
  }

  if (options.alternateLocales !== undefined) {
    if (!Array.isArray(options.alternateLocales)) {
      throw new SEOValidationError("alternateLocales must be an array");
    }
    for (const locale of options.alternateLocales) {
      if (!isNonEmptyString(locale)) {
        throw new SEOValidationError(
          "alternateLocales[] entries must be non-empty strings"
        );
      }
    }
  }

  if (options.siteAlternateNames !== undefined) {
    if (!Array.isArray(options.siteAlternateNames)) {
      throw new SEOValidationError("siteAlternateNames must be an array");
    }
    for (const name of options.siteAlternateNames) {
      if (!isNonEmptyString(name)) {
        throw new SEOValidationError(
          "siteAlternateNames[] entries must be non-empty strings"
        );
      }
    }
  }

  if (options.alternates !== undefined) {
    if (!Array.isArray(options.alternates)) {
      throw new SEOValidationError("alternates must be an array");
    }
    for (const [index, alternate] of options.alternates.entries()) {
      if (!isRecord(alternate)) {
        throw new SEOValidationError(`alternates[${index}] must be an object`);
      }
      if (!isNonEmptyString(alternate.hreflang)) {
        throw new SEOValidationError(
          `alternates[${index}].hreflang is required and cannot be empty`
        );
      }
      if (!isNonEmptyString(alternate.href)) {
        throw new SEOValidationError(
          `alternates[${index}].href is required and cannot be empty`
        );
      }
      if (strict && !isValidUrl(alternate.href)) {
        throw new SEOValidationError(
          `alternates[${index}].href is not a valid HTTP(S) URL`
        );
      }
    }
  }

  if (
    options.canonical !== undefined &&
    typeof options.canonical !== "boolean"
  ) {
    throw new SEOValidationError("canonical must be a boolean");
  }
  if (
    options.validateLength !== undefined &&
    typeof options.validateLength !== "boolean"
  ) {
    throw new SEOValidationError("validateLength must be a boolean");
  }

  if (options.keywords !== undefined) {
    if (!Array.isArray(options.keywords)) {
      throw new SEOValidationError("keywords must be an array");
    }
    for (const keyword of options.keywords) {
      if (!isNonEmptyString(keyword)) {
        throw new SEOValidationError(
          "keywords[] entries must be non-empty strings"
        );
      }
    }
  }

  validateXCardOptions(options);

  if (strict) {
    if (!isValidUrl(options.url)) {
      throw new SEOValidationError(`url is not a valid URL: ${options.url}`);
    }

    if (!isValidUrl(options.image)) {
      throw new SEOValidationError(`image is not a valid URL: ${options.image}`);
    }

    if (options.siteUrl !== undefined && !isValidUrl(options.siteUrl)) {
      throw new SEOValidationError(
        `siteUrl is not a valid HTTP(S) URL: ${options.siteUrl}`
      );
    }
  }

  if (options.validateLength) {
    if (options.title.length > 60) {
      console.warn(
        `[leaf-seo] Title khá dài (${options.title.length} ký tự) và có thể bị cắt tùy thiết bị.`
      );
    }
    if (options.description.length > 160) {
      console.warn(
        `[leaf-seo] Description khá dài (${options.description.length} ký tự) và có thể bị cắt tùy thiết bị.`
      );
    }
  }
}

function validateProductOptions(
  options: BaseMetaOptions & { type: "product" } & ProductOptions
): void {
  if (!Number.isFinite(options.price) || options.price <= 0) {
    throw new SEOValidationError(
      `product.price must be greater than zero for Google merchant listings. Got: ${String(options.price)}`
    );
  }

  if (!isNonEmptyString(options.currency)) {
    throw new SEOValidationError("product.currency is required");
  }

  if (!/^[A-Z]{3}$/.test(options.currency)) {
    throw new SEOValidationError(
      `product.currency must be a 3-letter uppercase ISO 4217 code. Got: ${options.currency}`
    );
  }

  if (!SUPPORTED_CURRENCIES.has(options.currency)) {
    throw new SEOValidationError(
      `product.currency is not a supported ISO 4217 currency: ${options.currency}`
    );
  }

  if (!isNonEmptyString(options.brand)) {
    throw new SEOValidationError("product.brand is required");
  }
  validateOptionalString(options.sku, "product.sku");
  validateOptionalString(options.mpn, "product.mpn");
  validateOptionalString(options.gtin, "product.gtin");
  validateOptionalString(options.category, "product.category");
  validateOptionalString(options.color, "product.color");
  validateOptionalString(options.material, "product.material");
  validateOptionalString(options.pattern, "product.pattern");
  validateOptionalString(options.size, "product.size");
  if (
    options.gtin !== undefined &&
    !/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(options.gtin)
  ) {
    throw new SEOValidationError(
      "product.gtin must contain 8, 12, 13, or 14 digits"
    );
  }
  if (options.gtin !== undefined && !hasValidGtinCheckDigit(options.gtin)) {
    throw new SEOValidationError("product.gtin has an invalid check digit");
  }
  if (
    options.priceValidUntil !== undefined &&
    (!isNonEmptyString(options.priceValidUntil) ||
      !isValidISO8601Date(options.priceValidUntil))
  ) {
    throw new SEOValidationError(
      "product.priceValidUntil must be a valid ISO 8601 date"
    );
  }

  if (!PRODUCT_AVAILABILITIES.includes(options.availability)) {
    throw new SEOValidationError(
      `product.availability must be one of: ${PRODUCT_AVAILABILITIES.join(", ")}. Got: ${String(options.availability)}`
    );
  }

  if (!PRODUCT_CONDITIONS.includes(options.condition)) {
    throw new SEOValidationError(
      `product.condition must be one of: ${PRODUCT_CONDITIONS.join(", ")}. Got: ${String(options.condition)}`
    );
  }

  if (options.shippingDetails !== undefined) {
    if (!Array.isArray(options.shippingDetails)) {
      throw new SEOValidationError("product.shippingDetails must be an array");
    }
    if (options.shippingDetails.length === 0) {
      throw new SEOValidationError(
        "product.shippingDetails must contain at least one entry"
      );
    }
    for (const [index, shipping] of options.shippingDetails.entries()) {
      if (!isRecord(shipping)) {
        throw new SEOValidationError(
          `product.shippingDetails[${index}] must be an object`
        );
      }
      const prefix = `product.shippingDetails[${index}]`;
      if (
        !isNonEmptyString(shipping.country) ||
        !/^[A-Z]{2}$/.test(shipping.country)
      ) {
        throw new SEOValidationError(
          `${prefix}.country must be a 2-letter uppercase ISO 3166-1 code`
        );
      }
      const regions = Array.isArray(shipping.region)
        ? shipping.region
        : shipping.region === undefined
          ? []
          : [shipping.region];
      if (regions.some((region) => !isNonEmptyString(region))) {
        throw new SEOValidationError(
          `${prefix}.region must contain non-empty region codes`
        );
      }
      validateNonNegativeNumber(shipping.rate, `${prefix}.rate`);
      validateOptionalString(shipping.currency, `${prefix}.currency`);
      const shippingCurrency = shipping.currency ?? options.currency;
      if (
        !/^[A-Z]{3}$/.test(shippingCurrency) ||
        !SUPPORTED_CURRENCIES.has(shippingCurrency)
      ) {
        throw new SEOValidationError(
          `${prefix}.currency is not a supported ISO 4217 currency`
        );
      }
      for (const timingField of ["handlingTime", "transitTime"] as const) {
        const timing = shipping[timingField];
        if (timing === undefined) continue;
        if (!isRecord(timing)) {
          throw new SEOValidationError(
            `${prefix}.${timingField} must be an object`
          );
        }
        validateNonNegativeInteger(
          timing.minDays,
          `${prefix}.${timingField}.minDays`
        );
        validateNonNegativeInteger(
          timing.maxDays,
          `${prefix}.${timingField}.maxDays`
        );
        if (
          typeof timing.minDays === "number" &&
          typeof timing.maxDays === "number" &&
          timing.minDays > timing.maxDays
        ) {
          throw new SEOValidationError(
            `${prefix}.${timingField}.minDays cannot exceed maxDays`
          );
        }
      }
    }
  }

  if (options.merchantReturnPolicy !== undefined) {
    const policy = options.merchantReturnPolicy;
    if (!isRecord(policy)) {
      throw new SEOValidationError(
        "product.merchantReturnPolicy must be an object"
      );
    }
    const countries = Array.isArray(policy.applicableCountry)
      ? policy.applicableCountry
      : [policy.applicableCountry];
    if (countries.length === 0 || countries.length > 50) {
      throw new SEOValidationError(
        "product.merchantReturnPolicy.applicableCountry must contain between 1 and 50 countries"
      );
    }
    if (
      countries.some(
        (country) => !isNonEmptyString(country) || !/^[A-Z]{2}$/.test(country)
      )
    ) {
      throw new SEOValidationError(
        "product.merchantReturnPolicy.applicableCountry must use uppercase ISO 3166-1 country codes"
      );
    }
    if (
      !RETURN_POLICY_CATEGORIES.includes(
        policy.returnPolicyCategory as never
      )
    ) {
      throw new SEOValidationError(
        `product.merchantReturnPolicy.returnPolicyCategory must be one of: ${RETURN_POLICY_CATEGORIES.join(", ")}`
      );
    }
    if (policy.returnPolicyCategory === "MerchantReturnFiniteReturnWindow") {
      if (policy.merchantReturnDays === undefined) {
        throw new SEOValidationError(
          "product.merchantReturnPolicy.merchantReturnDays is required for a finite return window"
        );
      }
      validateNonNegativeInteger(
        policy.merchantReturnDays,
        "product.merchantReturnPolicy.merchantReturnDays"
      );
    }
    if (
      policy.returnMethod !== undefined &&
      (Array.isArray(policy.returnMethod)
        ? policy.returnMethod.length === 0 ||
          policy.returnMethod.some(
            (method) => !RETURN_METHODS.includes(method as never)
          )
        : !RETURN_METHODS.includes(policy.returnMethod as never))
    ) {
      throw new SEOValidationError(
        `product.merchantReturnPolicy.returnMethod must be one of: ${RETURN_METHODS.join(", ")}`
      );
    }
    if (
      policy.returnFees !== undefined &&
      !RETURN_FEES.includes(policy.returnFees as never)
    ) {
      throw new SEOValidationError(
        `product.merchantReturnPolicy.returnFees must be one of: ${RETURN_FEES.join(", ")}`
      );
    }
    if (policy.returnFees === "ReturnShippingFees") {
      if (!isRecord(policy.returnShippingFeesAmount)) {
        throw new SEOValidationError(
          "product.merchantReturnPolicy.returnShippingFeesAmount is required when returnFees is ReturnShippingFees"
        );
      }
      validateNonNegativeNumber(
        policy.returnShippingFeesAmount.value,
        "product.merchantReturnPolicy.returnShippingFeesAmount.value"
      );
      if (Number(policy.returnShippingFeesAmount.value) === 0) {
        throw new SEOValidationError(
          "product.merchantReturnPolicy.returnShippingFeesAmount.value must be greater than 0"
        );
      }
      const returnCurrency =
        policy.returnShippingFeesAmount.currency ?? options.currency;
      if (
        !isNonEmptyString(returnCurrency) ||
        !/^[A-Z]{3}$/.test(returnCurrency) ||
        !SUPPORTED_CURRENCIES.has(returnCurrency)
      ) {
        throw new SEOValidationError(
          "product.merchantReturnPolicy.returnShippingFeesAmount.currency must be a supported ISO 4217 currency"
        );
      }
    } else if (policy.returnShippingFeesAmount !== undefined) {
      throw new SEOValidationError(
        "product.merchantReturnPolicy.returnShippingFeesAmount can only be used with ReturnShippingFees"
      );
    }
  }

  if (options.additionalProperties !== undefined) {
    if (!Array.isArray(options.additionalProperties)) {
      throw new SEOValidationError(
        "product.additionalProperties must be an array"
      );
    }
    for (const property of options.additionalProperties) {
      if (!isRecord(property)) {
        throw new SEOValidationError(
          "product.additionalProperties[] entries must be objects"
        );
      }
      if (
        !isNonEmptyString(property.name) ||
        !isNonEmptyString(property.value)
      ) {
        throw new SEOValidationError(
          "product.additionalProperties[] requires non-empty name and value"
        );
      }
    }
  }

  if (options.reviews !== undefined) {
    if (!Array.isArray(options.reviews)) {
      throw new SEOValidationError("product.reviews must be an array");
    }
    for (const review of options.reviews) {
      if (!isRecord(review)) {
        throw new SEOValidationError(
          "product.reviews[] entries must be objects"
        );
      }
      if (!isNonEmptyString(review.author)) {
        throw new SEOValidationError(
          "product.reviews[].author is required and cannot be empty"
        );
      }
      if (
        !Number.isFinite(review.rating) ||
        review.rating < 1 ||
        review.rating > 5
      ) {
        throw new SEOValidationError(
          `product.reviews[].rating must be between 1 and 5. Got: ${String(review.rating)}`
        );
      }
    }
  }

  if (options.aggregateRating !== undefined) {
    if (!isRecord(options.aggregateRating)) {
      throw new SEOValidationError(
        "product.aggregateRating must be an object"
      );
    }
    if (
      !Number.isFinite(options.aggregateRating.ratingValue) ||
      options.aggregateRating.ratingValue < 1 ||
      options.aggregateRating.ratingValue > 5
    ) {
      throw new SEOValidationError(
        `product.aggregateRating.ratingValue must be between 1 and 5. Got: ${String(options.aggregateRating.ratingValue)}`
      );
    }
    if (
      !Number.isInteger(options.aggregateRating.reviewCount) ||
      options.aggregateRating.reviewCount < 1
    ) {
      throw new SEOValidationError(
        `product.aggregateRating.reviewCount must be a positive integer. Got: ${String(options.aggregateRating.reviewCount)}`
      );
    }
  }
}

function validateArticleOptions(
  options: BaseMetaOptions & { type: "article" } & ArticleOptions
): void {
  if (!isNonEmptyString(options.author)) {
    throw new SEOValidationError(
      "article.author is required and cannot be empty"
    );
  }

  if (
    options.articleType !== undefined &&
    !["Article", "BlogPosting", "NewsArticle"].includes(options.articleType)
  ) {
    throw new SEOValidationError(
      `article.articleType is not supported: ${String(options.articleType)}`
    );
  }

  if (!isNonEmptyString(options.publishedDate)) {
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
    options.modifiedDate !== undefined &&
    (!isNonEmptyString(options.modifiedDate) ||
      !isValidISO8601Date(options.modifiedDate))
  ) {
    throw new SEOValidationError(
      `article.modifiedDate must be a valid ISO 8601 date. Got: ${String(options.modifiedDate)}`
    );
  }

  validateOptionalString(options.authorUrl, "article.authorUrl");
  if (options.authorUrl && !isValidUrl(options.authorUrl)) {
    throw new SEOValidationError(
      `article.authorUrl is not a valid HTTP(S) URL: ${options.authorUrl}`
    );
  }
  validateOptionalString(options.publisherLogo, "article.publisherLogo");
  if (options.publisherLogo && !isValidUrl(options.publisherLogo)) {
    throw new SEOValidationError(
      `article.publisherLogo is not a valid HTTP(S) URL: ${options.publisherLogo}`
    );
  }
  validateOptionalString(options.articleSection, "article.articleSection");
  if (options.articleTags !== undefined) {
    if (!Array.isArray(options.articleTags)) {
      throw new SEOValidationError("article.articleTags must be an array");
    }
    for (const tag of options.articleTags) {
      if (!isNonEmptyString(tag)) {
        throw new SEOValidationError(
          "article.articleTags[] entries must be non-empty strings"
        );
      }
    }
  }
}

function validateProfileOptions(
  options: BaseMetaOptions & { type: "profile" } & ProfileOptions
): void {
  if (!isNonEmptyString(options.name)) {
    throw new SEOValidationError(
      "profile.name is required and cannot be empty"
    );
  }
  validateOptionalString(options.firstName, "profile.firstName");
  validateOptionalString(options.lastName, "profile.lastName");
  validateOptionalString(options.username, "profile.username");
  validateOptionalString(options.jobTitle, "profile.jobTitle");
  validateOptionalString(options.identifier, "profile.identifier");
  for (const field of ["dateCreated", "dateModified"] as const) {
    const value = options[field];
    if (
      value !== undefined &&
      (!isNonEmptyString(value) || !isValidISO8601Date(value))
    ) {
      throw new SEOValidationError(
        `profile.${field} must be a valid ISO 8601 date`
      );
    }
  }
  if (
    options.gender !== undefined &&
    !["male", "female"].includes(options.gender)
  ) {
    throw new SEOValidationError(
      `profile.gender must be male or female. Got: ${String(options.gender)}`
    );
  }

  if (options.sameAs !== undefined) {
    if (!Array.isArray(options.sameAs)) {
      throw new SEOValidationError("profile.sameAs must be an array");
    }
    for (const url of options.sameAs) {
      if (!isNonEmptyString(url)) {
        throw new SEOValidationError(
          "profile.sameAs[] entries must be non-empty strings"
        );
      }
      if (!isValidUrl(url)) {
        throw new SEOValidationError(
          `profile.sameAs[] is not a valid HTTP(S) URL: ${url}`
        );
      }
    }
  }
}

function validateMetaOptions(options: MetaOptions, strict = false): void {
  if (!isRecord(options)) {
    throw new SEOValidationError("options must be an object");
  }
  validateBaseOptions(options, strict);

  const type = (options as { type?: unknown }).type;
  if (
    typeof type !== "string" ||
    !["website", "webpage", "profile", "product", "article"].includes(type)
  ) {
    throw new SEOValidationError(`type is not supported: ${String(type)}`);
  }

  if (type === "webpage" && !isNonEmptyString(options.siteUrl)) {
    throw new SEOValidationError(
      "siteUrl is required for webpage options and must point to the homepage"
    );
  }

  if (type === "website" && options.siteUrl !== undefined) {
    const pageUrl = normalizeComparableUrl(options.url);
    const siteUrl = normalizeComparableUrl(options.siteUrl);
    if (pageUrl && siteUrl && pageUrl !== siteUrl) {
      throw new SEOValidationError(
        "website options describe the homepage, so url and siteUrl must match; use type webpage for inner pages"
      );
    }
  }

  if (strict && type === "website" && !isDomainRootUrl(options.url)) {
    throw new SEOValidationError(
      "website.url must be a domain or subdomain root URL; use type webpage for inner pages"
    );
  }

  if (
    strict &&
    options.siteUrl !== undefined &&
    !isDomainRootUrl(options.siteUrl)
  ) {
    throw new SEOValidationError(
      "siteUrl must be a domain or subdomain root URL"
    );
  }

  if (isProductOptions(options)) {
    validateProductOptions(options);
  } else if (isArticleOptions(options)) {
    validateArticleOptions(options);
  } else if (isProfileOptions(options)) {
    validateProfileOptions(options);
  }
}

function validateBreadcrumbItems(
  items: BreadcrumbItem[],
  strict = false
): void {
  if (!Array.isArray(items)) {
    throw new SEOValidationError("breadcrumbs must be an array");
  }

  if (items.length === 1) {
    throw new SEOValidationError(
      "breadcrumbs must contain at least 2 items when provided"
    );
  }

  for (const [index, item] of items.entries()) {
    if (!isRecord(item)) {
      throw new SEOValidationError("breadcrumb entries must be objects");
    }
    if (!Number.isInteger(item.position) || item.position < 1) {
      throw new SEOValidationError(
        `breadcrumb.position must be a positive integer. Got: ${String(item.position)}`
      );
    }
    if (item.position !== index + 1) {
      throw new SEOValidationError(
        `breadcrumb.position must match its 1-based array position. Expected: ${index + 1}, got: ${String(item.position)}`
      );
    }
    if (!isNonEmptyString(item.name)) {
      throw new SEOValidationError(
        "breadcrumb.name is required and cannot be empty"
      );
    }
    const isLastItem = index === items.length - 1;
    if (!isLastItem && !isNonEmptyString(item.id)) {
      throw new SEOValidationError(
        "breadcrumb.id is required for every item except the last"
      );
    }
    if (
      item.id !== undefined &&
      (!isNonEmptyString(item.id) || (strict && !isValidUrl(item.id)))
    ) {
      throw new SEOValidationError(
        `breadcrumb.id is not a valid URL: ${item.id}`
      );
    }
  }
}

function validateMetaTags(tags: MetaTag[], field = "customTags"): void {
  if (!Array.isArray(tags)) {
    throw new SEOValidationError(`${field} must be an array`);
  }

  for (const [index, tag] of tags.entries()) {
    const itemField = `${field}[${index}]`;
    if (!isRecord(tag)) {
      throw new SEOValidationError(`${itemField} must be an object`);
    }
    const value: Record<string, unknown> = tag;

    if ("charset" in value) {
      if (!isNonEmptyString(value.charset)) {
        throw new SEOValidationError(`${itemField}.charset must be non-empty`);
      }
    } else if ("rel" in value || "href" in value) {
      if (!isNonEmptyString(value.rel) || !isNonEmptyString(value.href)) {
        throw new SEOValidationError(
          `${itemField} requires non-empty rel and href strings`
        );
      }
      validateOptionalString(value.hreflang, `${itemField}.hreflang`);
    } else if ("property" in value) {
      if (
        !isNonEmptyString(value.property) ||
        typeof value.content !== "string"
      ) {
        throw new SEOValidationError(
          `${itemField} requires a non-empty property and string content`
        );
      }
    } else if ("httpEquiv" in value) {
      if (
        !isNonEmptyString(value.httpEquiv) ||
        typeof value.content !== "string"
      ) {
        throw new SEOValidationError(
          `${itemField} requires a non-empty httpEquiv and string content`
        );
      }
    } else if ("name" in value) {
      if (!isNonEmptyString(value.name) || typeof value.content !== "string") {
        throw new SEOValidationError(
          `${itemField} requires a non-empty name and string content`
        );
      }
    } else {
      throw new SEOValidationError(`${itemField} has an unsupported shape`);
    }
  }
}

export type XPlayerOptions = {
  url: string;
  width: number;
  height: number;
  stream?: string;
};

export type XAppPlatform = {
  id: string;
  name?: string;
  url?: string;
};

type XAppPlatforms = {
  iphone?: XAppPlatform;
  ipad?: XAppPlatform;
  googlePlay?: XAppPlatform;
};

type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Keys extends keyof T
  ? Required<Pick<T, Keys>> & Partial<Omit<T, Keys>>
  : never;

export type XAppOptions = RequireAtLeastOne<XAppPlatforms>;

export type XCardOptions =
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

/** @deprecated Use XPlayerOptions. The HTML namespace remains twitter:*. */
export type TwitterPlayerOptions = XPlayerOptions;
/** @deprecated Use XAppPlatform. The HTML namespace remains twitter:*. */
export type TwitterAppPlatform = XAppPlatform;
/** @deprecated Use XAppOptions. The HTML namespace remains twitter:*. */
export type TwitterAppOptions = XAppOptions;
/** @deprecated Use XCardOptions. The HTML namespace remains twitter:*. */
export type TwitterCardOptions = XCardOptions;

export type ImageMetadata = {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  type?: string;
};

export type AlternateLink = {
  hreflang: string;
  href: string;
};

type BaseMetaFields = {
  title: string; // Tiêu đề trang (bắt buộc, nên ngắn gọn và mô tả đúng nội dung)
  description: string; // Meta description (bắt buộc, nên là bản tóm tắt hữu ích)
  image: string; // URL hình ảnh đại diện (tuyệt đối, kích thước >=1200x630)
  imageAlt?: string; // Mô tả ảnh cho Open Graph/Twitter accessibility
  imageWidth?: number; // Chiều rộng ảnh chính
  imageHeight?: number; // Chiều cao ảnh chính
  imageType?: string; // MIME type, ví dụ image/jpeg
  additionalImages?: ImageMetadata[]; // Ảnh bổ sung cho social/JSON-LD
  url: string; // URL chuẩn (canonical)
  siteName: string; // og:site_name
  siteUrl?: string; // URL homepage; bắt buộc với type webpage
  siteAlternateNames?: string[]; // Tên website thay thế
  keywords?: string[]; // Tùy chọn, join bằng comma
  locale?: string; // og:locale, mặc định vi_VN
  alternateLocales?: string[]; // og:locale:alternate
  alternates?: AlternateLink[]; // link rel=alternate hreflang
  twitterSite?: string; // @username của website
  twitterCreator?: string; // @username của tác giả nội dung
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

export type BaseMetaOptions = BaseMetaFields & XCardOptions;

export type ProductOptions = {
  price: number; // Giá sản phẩm (VND hoặc currency)
  currency: string; // 'VND'
  availability: (typeof PRODUCT_AVAILABILITIES)[number]; // schema availability
  condition: (typeof PRODUCT_CONDITIONS)[number]; // schema itemCondition
  brand: string; // Thương hiệu
  sku?: string; // SKU
  mpn?: string; // MPN
  gtin?: string; // GTIN-8/12/13/14
  priceValidUntil?: string; // ISO date
  category?: string;
  color?: string;
  material?: string;
  pattern?: string;
  size?: string;
  shippingDetails?: ProductShippingDetails[];
  merchantReturnPolicy?: MerchantReturnPolicy;
  additionalProperties?: { name: string; value: string }[]; // Thông số kỹ thuật
  reviews?: { author: string; rating: number }[]; // Đánh giá mẫu
  aggregateRating?: { ratingValue: number; reviewCount: number }; // Tổng đánh giá
};

export type ProductShippingDetails = {
  country: string;
  region?: string | string[];
  rate: number;
  currency?: string;
  handlingTime?: { minDays: number; maxDays: number };
  transitTime?: { minDays: number; maxDays: number };
};

export type MerchantReturnPolicy = {
  applicableCountry: string | string[];
  returnPolicyCategory: (typeof RETURN_POLICY_CATEGORIES)[number];
  merchantReturnDays?: number;
  returnMethod?:
    | (typeof RETURN_METHODS)[number]
    | (typeof RETURN_METHODS)[number][];
  returnFees?: (typeof RETURN_FEES)[number];
  returnShippingFeesAmount?: { value: number; currency?: string };
};

export type ArticleOptions = {
  author: string; // Tác giả
  authorUrl?: string; // URL hồ sơ tác giả cho Open Graph/JSON-LD
  publishedDate: string; // ISO date
  modifiedDate?: string; // ISO date
  articleType?: "Article" | "BlogPosting" | "NewsArticle";
  publisherLogo?: string;
  articleSection?: string;
  articleTags?: string[];
};

export type ProfileOptions = {
  name: string; // Tên người, tách biệt với title của trang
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

export type WebPageOptions = {
  siteUrl: string;
};

// Discriminated union type để TypeScript có thể narrow đúng
export type MetaOptions =
  | (BaseMetaOptions & { type: "website" })
  | (BaseMetaOptions & { type: "webpage" } & WebPageOptions)
  | (BaseMetaOptions & { type: "profile" } & ProfileOptions)
  | (BaseMetaOptions & { type: "product" } & ProductOptions)
  | (BaseMetaOptions & { type: "article" } & ArticleOptions);

export type MetaTag =
  | { name: string; content: string }
  | { property: string; content: string }
  | { charset: string }
  | { httpEquiv: string; content: string }
  | { rel: string; href: string; hreflang?: string }; // Cho link tags

export type SchemaScript = {
  type: "application/ld+json";
  content: string; // JSON string
};

export type BreadcrumbItem = {
  position: number;
  name: string;
  id?: string;
};

// Base config chỉ chứa default dùng chung. App/Player metadata phải nằm cùng
// overrides để TypeScript có thể giữ quan hệ giữa card type và required fields.
export type BaseMetaConfig = Partial<
  Pick<
    BaseMetaFields,
    | "siteName"
    | "imageAlt"
    | "imageWidth"
    | "imageHeight"
    | "imageType"
    | "additionalImages"
    | "keywords"
    | "locale"
    | "alternateLocales"
    | "alternates"
    | "siteUrl"
    | "siteAlternateNames"
    | "twitterSite"
    | "twitterCreator"
    | "fbAppId"
    | "robots"
    | "themeColor"
    | "favicon"
    | "canonical"
    | "appleTouchIcon"
    | "validateLength"
  > & { twitterCard: "summary" | "summary_large_image" }
>;

export type MetaType = MetaOptions["type"];
export type MetaOptionsFor<T extends MetaType> = Extract<
  MetaOptions,
  { type: T }
>;

type RequiredPageField = "title" | "description" | "image" | "url";
type InheritedMetaField = Exclude<keyof BaseMetaConfig, "twitterCard">;

type MetaOverrideForOption<T extends MetaOptions> = Pick<
  T,
  RequiredPageField | "type"
> &
  Partial<Pick<T, Extract<InheritedMetaField, keyof T>>> &
  Omit<T, RequiredPageField | "type" | InheritedMetaField>;

export type MetaOverrides<T extends MetaType> =
  MetaOptionsFor<T> extends infer Option
    ? Option extends MetaOptions
      ? MetaOverrideForOption<Option>
      : never
    : never;

type BaseMetaConfigWithSiteName = BaseMetaConfig &
  Required<Pick<BaseMetaFields, "siteName">>;
type MetaOverridesWithSiteName<T extends MetaType> = MetaOverrides<T> &
  Pick<BaseMetaFields, "siteName">;
type BaseMetaConfigWithSiteUrl = BaseMetaConfig &
  Required<Pick<BaseMetaFields, "siteUrl">>;
type MetaOverridesWithSiteUrl<T extends MetaType> = MetaOverrides<T> &
  Required<Pick<BaseMetaFields, "siteUrl">>;
type NonWebPageMetaType = Exclude<MetaType, "webpage">;

// Base hoặc overrides phải cung cấp siteName; các field riêng của product/article
// luôn giữ trạng thái required ở compile time và được validate lại ở runtime.
export function extendMetaOptions<T extends NonWebPageMetaType>(
  base: BaseMetaConfigWithSiteName,
  overrides: MetaOverrides<T>
): MetaOptionsFor<T>;
export function extendMetaOptions<T extends NonWebPageMetaType>(
  base: BaseMetaConfig,
  overrides: MetaOverridesWithSiteName<T>
): MetaOptionsFor<T>;
export function extendMetaOptions(
  base: BaseMetaConfigWithSiteName & BaseMetaConfigWithSiteUrl,
  overrides: MetaOverrides<"webpage">
): MetaOptionsFor<"webpage">;
export function extendMetaOptions(
  base: BaseMetaConfigWithSiteName,
  overrides: MetaOverridesWithSiteUrl<"webpage">
): MetaOptionsFor<"webpage">;
export function extendMetaOptions(
  base: BaseMetaConfigWithSiteUrl,
  overrides: MetaOverridesWithSiteName<"webpage">
): MetaOptionsFor<"webpage">;
export function extendMetaOptions(
  base: BaseMetaConfig,
  overrides: MetaOverridesWithSiteName<"webpage"> &
    MetaOverridesWithSiteUrl<"webpage">
): MetaOptionsFor<"webpage">;
export function extendMetaOptions(
  base: BaseMetaConfig,
  overrides: object
): MetaOptions {
  const merged = { ...base, ...overrides } as MetaOptions;
  validateMetaOptions(merged);
  return merged;
}

// Hàm chính generateMetaTags: Trả về mảng MetaTag[]
export function generateMetaTags(
  options: MetaOptions,
  config?: { strict?: boolean; customTags?: MetaTag[] }
): MetaTag[] {
  try {
    validateMetaOptions(options, config?.strict ?? false);

    const {
      title,
      description,
      image,
      imageAlt = title,
      imageWidth,
      imageHeight,
      imageType,
      additionalImages = [],
      url,
      type,
      siteName,
      keywords = [],
      locale = "vi_VN",
      alternateLocales = [],
      alternates = [],
      twitterCard = "summary_large_image",
      twitterSite,
      twitterCreator,
      fbAppId,
      robots = "index, follow",
      themeColor,
      favicon = "/favicon.ico",
      canonical = true,
      appleTouchIcon,
    } = options;

    const tags: MetaTag[] = [
      { charset: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      { name: "description", content: description },
      { name: "robots", content: robots },
    ];

    if (keywords.length > 0) {
      tags.push({ name: "keywords", content: keywords.join(", ") });
    }
    if (themeColor) tags.push({ name: "theme-color", content: themeColor });

    if (canonical) tags.push({ rel: "canonical", href: url });
    for (const alternate of alternates) {
      tags.push({
        rel: "alternate",
        href: alternate.href,
        hreflang: alternate.hreflang,
      });
    }
    tags.push({ rel: "icon", href: favicon });
    if (appleTouchIcon) {
      tags.push({ rel: "apple-touch-icon", href: appleTouchIcon });
    }

    tags.push({ property: "og:title", content: title });
    tags.push({ property: "og:description", content: description });
    tags.push({ property: "og:image", content: image });
    tags.push({ property: "og:image:alt", content: imageAlt });
    if (imageWidth) {
      tags.push({ property: "og:image:width", content: String(imageWidth) });
    }
    if (imageHeight) {
      tags.push({ property: "og:image:height", content: String(imageHeight) });
    }
    if (imageType) {
      tags.push({ property: "og:image:type", content: imageType });
    }
    for (const additionalImage of additionalImages) {
      tags.push({ property: "og:image", content: additionalImage.url });
      if (additionalImage.alt) {
        tags.push({ property: "og:image:alt", content: additionalImage.alt });
      }
      if (additionalImage.width) {
        tags.push({
          property: "og:image:width",
          content: String(additionalImage.width),
        });
      }
      if (additionalImage.height) {
        tags.push({
          property: "og:image:height",
          content: String(additionalImage.height),
        });
      }
      if (additionalImage.type) {
        tags.push({ property: "og:image:type", content: additionalImage.type });
      }
    }
    tags.push({ property: "og:url", content: url });
    tags.push({
      property: "og:type",
      content: type === "webpage" ? "website" : type,
    });
    tags.push({ property: "og:site_name", content: siteName });
    tags.push({ property: "og:locale", content: locale });
    for (const alternateLocale of alternateLocales) {
      tags.push({
        property: "og:locale:alternate",
        content: alternateLocale,
      });
    }
    if (fbAppId) tags.push({ property: "fb:app_id", content: fbAppId });

    if (isArticleOptions(options)) {
      tags.push({
        property: "article:published_time",
        content: options.publishedDate,
      });
      tags.push({
        property: "article:modified_time",
        content: options.modifiedDate ?? options.publishedDate,
      });
      if (options.authorUrl) {
        tags.push({ property: "article:author", content: options.authorUrl });
      }
      if (options.articleSection) {
        tags.push({
          property: "article:section",
          content: options.articleSection,
        });
      }
      for (const articleTag of options.articleTags ?? []) {
        tags.push({ property: "article:tag", content: articleTag });
      }
    } else if (isProfileOptions(options)) {
      if (options.firstName) {
        tags.push({ property: "profile:first_name", content: options.firstName });
      }
      if (options.lastName) {
        tags.push({ property: "profile:last_name", content: options.lastName });
      }
      if (options.username) {
        tags.push({ property: "profile:username", content: options.username });
      }
      if (options.gender) {
        tags.push({ property: "profile:gender", content: options.gender });
      }
    }

    tags.push({ name: "twitter:card", content: twitterCard });
    tags.push({ name: "twitter:title", content: title });
    tags.push({ name: "twitter:description", content: description });
    tags.push({ name: "twitter:image", content: image });
    tags.push({ name: "twitter:image:alt", content: imageAlt });
    if (twitterSite) tags.push({ name: "twitter:site", content: twitterSite });
    if (twitterCreator) {
      tags.push({ name: "twitter:creator", content: twitterCreator });
    }

    if (options.twitterCard === "player") {
      tags.push({ name: "twitter:player", content: options.twitterPlayer.url });
      tags.push({
        name: "twitter:player:width",
        content: String(options.twitterPlayer.width),
      });
      tags.push({
        name: "twitter:player:height",
        content: String(options.twitterPlayer.height),
      });
      if (options.twitterPlayer.stream) {
        tags.push({
          name: "twitter:player:stream",
          content: options.twitterPlayer.stream,
        });
      }
    } else if (options.twitterCard === "app") {
      const appPlatforms = [
        ["iphone", "iphone"],
        ["ipad", "ipad"],
        ["googlePlay", "googleplay"],
      ] as const;
      for (const [optionKey, tagSuffix] of appPlatforms) {
        const platform = options.twitterApp[optionKey];
        if (!platform) continue;
        tags.push({
          name: `twitter:app:id:${tagSuffix}`,
          content: platform.id,
        });
        if (platform.name) {
          tags.push({
            name: `twitter:app:name:${tagSuffix}`,
            content: platform.name,
          });
        }
        if (platform.url) {
          tags.push({
            name: `twitter:app:url:${tagSuffix}`,
            content: platform.url,
          });
        }
      }
    }

    if (config?.customTags !== undefined) {
      validateMetaTags(config.customTags);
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

function createSchemaImage(options: BaseMetaOptions): unknown {
  const hasPrimaryMetadata =
    options.imageWidth !== undefined ||
    options.imageHeight !== undefined ||
    options.imageType !== undefined ||
    options.imageAlt !== undefined;

  if (!hasPrimaryMetadata && !options.additionalImages?.length) {
    return options.image;
  }

  return [
    {
      "@type": "ImageObject",
      url: options.image,
      contentUrl: options.image,
      caption: options.imageAlt ?? options.title,
      width: options.imageWidth,
      height: options.imageHeight,
      encodingFormat: options.imageType,
    },
    ...(options.additionalImages ?? []).map((image) => ({
      "@type": "ImageObject",
      url: image.url,
      contentUrl: image.url,
      caption: image.alt,
      width: image.width,
      height: image.height,
      encodingFormat: image.type,
    })),
  ];
}

function createQuantitativeDays(range: {
  minDays: number;
  maxDays: number;
}): Record<string, unknown> {
  return {
    "@type": "QuantitativeValue",
    minValue: range.minDays,
    maxValue: range.maxDays,
    unitCode: "DAY",
  };
}

// Hàm bổ sung: generateSchemaScripts - Trả về mảng script JSON-LD dựa trên type
// Bao quát Breadcrumb, Product, Article, WebSite, WebPage và ProfilePage.
export function generateSchemaScripts(
  options: MetaOptions,
  breadcrumbItems?: BreadcrumbItem[],
  config?: { strict?: boolean; searchUrlTemplate?: string }
): SchemaScript[] {
  try {
    const strict = config?.strict ?? false;
    validateMetaOptions(options, strict);
    if (breadcrumbItems !== undefined) {
      validateBreadcrumbItems(breadcrumbItems, strict);
    }

    if (config?.searchUrlTemplate) {
      if (options.type !== "website") {
        throw new SEOValidationError(
          "searchUrlTemplate can only be used with website options"
        );
      }
      if (!config.searchUrlTemplate.includes("{search_term_string}")) {
        throw new SEOValidationError(
          "searchUrlTemplate must contain {search_term_string}"
        );
      }
      const concreteSearchUrl = config.searchUrlTemplate.replace(
        "{search_term_string}",
        "example"
      );
      if (!isValidUrl(concreteSearchUrl)) {
        throw new SEOValidationError(
          `searchUrlTemplate is not a valid HTTP(S) URL: ${config.searchUrlTemplate}`
        );
      }
    }

    const schemas: SchemaScript[] = [];

    if (breadcrumbItems?.length) {
      const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems.map((item) =>
          item.id
            ? {
                "@type": "ListItem",
                position: item.position,
                item: { "@id": item.id, name: item.name },
              }
            : {
                "@type": "ListItem",
                position: item.position,
                name: item.name,
              }
        ),
      };
      schemas.push({
        type: "application/ld+json",
        content: serializeSchema(breadcrumbSchema),
      });
    }

    let mainSchema: Record<string, unknown> = {
      "@context": "https://schema.org",
      name: options.title,
      description: options.description,
      image: createSchemaImage(options),
      url: options.url,
    };

    switch (options.type) {
      case "product": {
        mainSchema = {
          ...mainSchema,
          "@type": "Product",
          offers: {
            "@type": "Offer",
            url: options.url,
            priceCurrency: options.currency,
            price: options.price,
            availability: `https://schema.org/${options.availability}`,
            itemCondition: `https://schema.org/${options.condition}`,
            priceValidUntil: options.priceValidUntil,
            seller: { "@type": "Organization", name: options.siteName },
            shippingDetails: options.shippingDetails?.map((shipping) => ({
              "@type": "OfferShippingDetails",
              shippingDestination: {
                "@type": "DefinedRegion",
                addressCountry: shipping.country,
                ...(shipping.region
                  ? { addressRegion: shipping.region }
                  : {}),
              },
              shippingRate: {
                "@type": "MonetaryAmount",
                value: shipping.rate,
                currency: shipping.currency ?? options.currency,
              },
              ...(shipping.handlingTime || shipping.transitTime
                ? {
                    deliveryTime: {
                      "@type": "ShippingDeliveryTime",
                      ...(shipping.handlingTime
                        ? {
                            handlingTime: createQuantitativeDays(
                              shipping.handlingTime
                            ),
                          }
                        : {}),
                      ...(shipping.transitTime
                        ? {
                            transitTime: createQuantitativeDays(
                              shipping.transitTime
                            ),
                          }
                        : {}),
                    },
                  }
                : {}),
            })),
            ...(options.merchantReturnPolicy
              ? {
                  hasMerchantReturnPolicy: {
                    "@type": "MerchantReturnPolicy",
                    applicableCountry:
                      options.merchantReturnPolicy.applicableCountry,
                    returnPolicyCategory: `https://schema.org/${options.merchantReturnPolicy.returnPolicyCategory}`,
                    merchantReturnDays:
                      options.merchantReturnPolicy.merchantReturnDays,
                    returnMethod: Array.isArray(
                      options.merchantReturnPolicy.returnMethod
                    )
                      ? options.merchantReturnPolicy.returnMethod.map(
                          (method) => `https://schema.org/${method}`
                        )
                      : options.merchantReturnPolicy.returnMethod
                        ? `https://schema.org/${options.merchantReturnPolicy.returnMethod}`
                        : undefined,
                    returnFees: options.merchantReturnPolicy.returnFees
                      ? `https://schema.org/${options.merchantReturnPolicy.returnFees}`
                      : undefined,
                    returnShippingFeesAmount:
                      options.merchantReturnPolicy.returnShippingFeesAmount
                        ? {
                            "@type": "MonetaryAmount",
                            value:
                              options.merchantReturnPolicy
                                .returnShippingFeesAmount.value,
                            currency:
                              options.merchantReturnPolicy
                                .returnShippingFeesAmount.currency ??
                              options.currency,
                          }
                        : undefined,
                  },
                }
              : {}),
          },
          brand: { "@type": "Brand", name: options.brand },
          sku: options.sku,
          mpn: options.mpn,
          ...(options.gtin
            ? { [`gtin${options.gtin.length}`]: options.gtin }
            : {}),
          category: options.category,
          color: options.color,
          material: options.material,
          pattern: options.pattern,
          size: options.size,
          additionalProperty: options.additionalProperties?.map(
            (property) => ({
              "@type": "PropertyValue",
              name: property.name,
              value: property.value,
            })
          ),
        };
        if (options.reviews) {
          mainSchema.review = options.reviews.map((review) => ({
            "@type": "Review",
            reviewRating: {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 5,
            },
            author: { "@type": "Person", name: review.author },
          }));
        }
        if (options.aggregateRating) {
          mainSchema.aggregateRating = {
            "@type": "AggregateRating",
            ratingValue: options.aggregateRating.ratingValue,
            reviewCount: options.aggregateRating.reviewCount,
          };
        }
        break;
      }

      case "article":
        mainSchema = {
          ...mainSchema,
          "@type": options.articleType ?? "Article",
          headline: options.title,
          author: {
            "@type": "Person",
            name: options.author,
            ...(options.authorUrl ? { url: options.authorUrl } : {}),
          },
          publisher: {
            "@type": "Organization",
            name: options.siteName,
            ...(options.publisherLogo
              ? {
                  logo: {
                    "@type": "ImageObject",
                    url: options.publisherLogo,
                  },
                }
              : {}),
          },
          datePublished: options.publishedDate,
          dateModified: options.modifiedDate ?? options.publishedDate,
          articleSection: options.articleSection,
          keywords: options.articleTags,
        };
        break;

      case "website":
        mainSchema = {
          ...mainSchema,
          "@type": "WebSite",
          name: options.siteName,
          alternateName: options.siteAlternateNames,
          ...(config?.searchUrlTemplate
            ? {
                potentialAction: {
                  "@type": "SearchAction",
                  target: config.searchUrlTemplate,
                  "query-input": "required name=search_term_string",
                },
              }
            : {}),
        };
        break;

      case "webpage":
        mainSchema = {
          ...mainSchema,
          "@type": "WebPage",
          isPartOf: {
            "@type": "WebSite",
            url: options.siteUrl,
            name: options.siteName,
            alternateName: options.siteAlternateNames,
          },
        };
        break;

      case "profile":
        mainSchema = {
          ...mainSchema,
          "@type": "ProfilePage",
          dateCreated: options.dateCreated,
          dateModified: options.dateModified,
          mainEntity: {
            "@type": "Person",
            name: options.name,
            url: options.url,
            image: options.image,
            description: options.description,
            identifier: options.identifier,
            ...(options.firstName ? { givenName: options.firstName } : {}),
            ...(options.lastName ? { familyName: options.lastName } : {}),
            ...(options.username ? { alternateName: options.username } : {}),
            ...(options.gender ? { gender: options.gender } : {}),
            ...(options.jobTitle ? { jobTitle: options.jobTitle } : {}),
            ...(options.sameAs ? { sameAs: options.sameAs } : {}),
          },
        };
        break;
    }

    schemas.push({
      type: "application/ld+json",
      content: serializeSchema(mainSchema),
    });

    return schemas;
  } catch (error) {
    if (error instanceof SEOSchemaError || error instanceof SEOValidationError) {
      throw error;
    }
    if (error instanceof TypeError) {
      throw new SEOSchemaError(`Failed to serialize schema: ${error.message}`);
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
        const safeCharset = shouldEscape
          ? escapeHtml(tag.charset)
          : tag.charset;
        html += `<meta charset="${safeCharset}">\n`;
      } else if ("rel" in tag && tag.rel && "href" in tag) {
        const safeHref = shouldEscape ? escapeHtml(tag.href) : tag.href;
        const safeRel = shouldEscape ? escapeHtml(tag.rel) : tag.rel;
        const hreflang = tag.hreflang
          ? ` hreflang="${shouldEscape ? escapeHtml(tag.hreflang) : tag.hreflang}"`
          : "";
        html += `<link rel="${safeRel}" href="${safeHref}"${hreflang}>\n`;
      } else if ("property" in tag && tag.property) {
        const safeProperty = shouldEscape
          ? escapeHtml(tag.property)
          : tag.property;
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        html += `<meta property="${safeProperty}" content="${safeContent}">\n`;
      } else if ("httpEquiv" in tag) {
        const safeHttpEquiv = shouldEscape
          ? escapeHtml(tag.httpEquiv)
          : tag.httpEquiv;
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        html += `<meta http-equiv="${safeHttpEquiv}" content="${safeContent}">\n`;
      } else if ("name" in tag && tag.name) {
        const safeName = shouldEscape ? escapeHtml(tag.name) : tag.name;
        const safeContent = shouldEscape ? escapeHtml(tag.content) : tag.content;
        html += `<meta name="${safeName}" content="${safeContent}">\n`;
      }
    });

    schemaScripts.forEach((script) => {
      try {
        JSON.parse(script.content);
        const safeJson = escapeJsonForHtmlScript(script.content);
        html += `<script type="application/ld+json">${safeJson}</script>\n`;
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
