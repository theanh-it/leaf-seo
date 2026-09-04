import {
  generateMetaTags,
  generateSchemaScripts,
  renderHead,
} from "../dist/index.js";

const options = {
  title: "Package smoke test",
  description: "Verifies the built ESM artifact",
  image: "https://example.com/image.jpg",
  url: "https://example.com/",
  type: "website",
  siteName: "Leaf SEO",
};

const html = renderHead(
  generateMetaTags(options),
  generateSchemaScripts(options),
  options.title
);

if (!html.includes("<title>Package smoke test</title>")) {
  throw new Error("Built package smoke test failed");
}

console.log("Built ESM package smoke test passed");
