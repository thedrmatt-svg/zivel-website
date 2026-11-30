const assert = require("node:assert/strict");
const { test } = require("node:test");
const { renderToStaticMarkup } = require("react-dom/server");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");

const slug = "benefits-of-infrared-sauna";
const route = "src/app/[locale]/blog/[slug]/page";
const setup = () => {
  const renderer = createLocationRenderer();
  return {
    ...renderer,
    post: renderer.source(`src/content/blog/${slug}`).default,
    registry: renderer.source("src/lib/data/blog"),
  };
};

test("brand article has one H1, exact metadata, and no hero image", async () => {
  const r = setup();
  const page = await r.render(route, { slug });
  assert.equal(page.querySelectorAll("h1").length, 1);
  assert.equal(page.querySelector("h1").text, r.post.title);
  assert.equal(page.querySelector("section").querySelectorAll("img").length, 0);
  const metadata = await r.source(route).generateMetadata({ params: Promise.resolve({ slug, locale: "en" }) });
  assert.deepEqual(metadata.title, { absolute: r.post.seoTitle });
  assert.equal(metadata.description, r.post.description);
  assert.equal(metadata.alternates.canonical, `https://www.zivel.com/blog/${slug}`);
  assert.equal(metadata.openGraph.title, r.post.seoTitle);
  assert.equal(metadata.twitter.description, r.post.description);
  assert.equal(r.post.brandOnly, true);
  assert.equal(r.registry.getPublishedBlogPosts()[0].slug, slug);
  assert(!r.registry.getEditorSourcePosts().some(post => post.slug === slug));
});

test("three inline images appear once in their approved positions with reserved space", async () => {
  const r = setup();
  const article = (await r.render(route, { slug })).querySelector("article");
  const images = article.querySelectorAll("img");
  assert.equal(images.length, 3);
  for (const image of images) {
    assert(Number(image.getAttribute("width")) > 0);
    assert(Number(image.getAttribute("height")) > 0);
    assert(image.getAttribute("alt").length > 10);
    assert.equal(image.getAttribute("class"), "h-auto w-full rounded-2xl");
  }
  const blocks = r.post.content;
  const comparison = blocks.findIndex(block => block.type === "heading" && block.text === "Infrared sauna vs. traditional sauna");
  assert.equal(blocks[comparison + 1].src, "https://cdn.marblism.com/ISbZ85nAwty.webp");
  for (const heading of ["How to tell if it’s working for you", "Infrared sauna FAQs"]) {
    const index = blocks.findIndex(block => block.type === "heading" && block.text === heading);
    assert.equal(blocks[index - 1].type, "image");
  }
});

test("every brand post's table of contents links only to H2 sections", async () => {
  const r = setup();
  for (const post of r.registry.getPublishedBlogPosts()) {
    const page = await r.render(route, { slug: post.slug });
    const headings = post.content.filter(block => block.type === "heading" && block.level === 2);
    const links = page.querySelector('nav[aria-label="Table of contents"]')?.querySelectorAll("a") ?? [];
    assert.equal(links.length, headings.length, post.slug);
    links.forEach((link, index) => {
      assert.equal(page.querySelector(link.getAttribute("href")).tagName, "H2", post.slug);
      assert(link.text.includes(headings[index].text), post.slug);
    });
    if (post.slug === slug) {
      assert.equal(links.length, 7);
      assert.equal(page.querySelector("article").querySelectorAll("h3").length, 14);
    }
  }
});

test("local blog contents omit H3s without removing them from the article", async () => {
  const r = setup();
  const post = {
    ...r.post, slug: "toc-test", content: [
      { type: "heading", level: 2, text: "Recovery overview" },
      { type: "paragraph", text: "Overview text." },
      { type: "heading", level: 3, text: "A detailed question" },
      { type: "paragraph", text: "Detailed answer." },
    ],
  };
  r.wrappers["@/lib/local-blog-store"] = { getPublishedEditorPosts: async () => [] };
  r.wrappers["@/lib/data/locationBlog"] = {
    getLocationBlogPostBySlug: () => post, getLocationBlogSlugs: () => [post.slug],
  };
  const page = await r.render("src/app/[locale]/locations/[state]/[city]/blog/[slug]/page", {
    state: "georgia", city: "buckhead", slug: post.slug,
  });
  const links = page.querySelector('nav[aria-label="Table of contents"]').querySelectorAll("a");
  assert.equal(links.length, 1);
  assert.equal(links[0].text.trim(), "Recovery overview");
  assert.equal(page.querySelector("article h3").text, "A detailed question");
  assert(page.querySelector("article").text.includes("Detailed answer."));
});

test("FAQ schema comes from exactly the six visible questions and answers", async () => {
  const r = setup();
  const page = await r.render(route, { slug });
  const schemas = page.querySelectorAll('script[type="application/ld+json"]').map(script => JSON.parse(script.text));
  assert.deepEqual(schemas.map(schema => schema["@type"]), ["Article", "BreadcrumbList", "FAQPage"]);
  const faqs = r.post.content.find(block => block.type === "faq").items;
  assert.equal(faqs.length, 6);
  assert.equal(schemas[2].mainEntity.length, 6);
  faqs.forEach((item, index) => {
    const heading = page.querySelector("article").querySelectorAll("h3").find(node => node.text === item.question);
    assert(heading);
    assert.equal(heading.nextElementSibling.text, item.answer);
    assert.equal(schemas[2].mainEntity[index].name, heading.text);
    assert.equal(schemas[2].mainEntity[index].acceptedAnswer.text, item.answer);
  });
});

test("rich text renders links and bold labels, escapes HTML, and rejects unsafe URLs", async () => {
  const r = setup();
  const article = (await r.render(route, { slug })).querySelector("article");
  assert(article.querySelectorAll("strong").some(node => node.text === "Session length:"));
  assert(article.querySelectorAll("strong").some(node => node.text === "20–35 minutes"));
  assert(article.querySelectorAll("a").some(node => node.text === "study of six male endurance athletes" &&
    node.getAttribute("href") === "https://doi.org/10.1016/j.jsams.2006.06.009"));
  assert(!article.text.includes("**"));
  assert(!article.text.includes("]("));
  const { BlogRichText } = r.source("src/components/blog/BlogContent");
  const render = content => renderToStaticMarkup(r.React.createElement(BlogRichText, { content }));
  assert(render([{ type: "text", text: "<script>alert(1)</script>" }]).includes("&lt;script&gt;"));
  for (const href of ["javascript:alert(1)", "data:text/html,test", "//other.example/path"]) {
    assert.throws(() => render([{ type: "link", text: "Unsafe", href }]), /Blog links must/);
  }
});

test("existing posts receive no new schema or image blocks; legacy text rendering stays unchanged", async () => {
  const r = setup();
  const { BlogParagraph, BlogListText } = r.source("src/components/blog/BlogContent");
  assert.equal(renderToStaticMarkup(r.React.createElement(BlogParagraph, {
    block: { type: "paragraph", text: "**Keep plain.** [text](https://example.com)" },
  })), "<p>**Keep plain.** [text](https://example.com)</p>");
  assert.equal(renderToStaticMarkup(r.React.createElement(BlogListText, {
    text: "Label: text", boldLead: true,
  })), "<strong>Label:</strong> text");
  for (const post of r.registry.getPublishedBlogPosts().filter(post => post.slug !== slug)) {
    const page = await r.render(route, { slug: post.slug });
    const schemas = page.querySelectorAll('script[type="application/ld+json"]').map(script => JSON.parse(script.text));
    assert.deepEqual(schemas.map(schema => schema["@type"]), ["Article", "BreadcrumbList"], post.slug);
    assert.equal(page.querySelector("article").querySelectorAll("img").length, 0, post.slug);
  }
});

test("homepage preserves the three Science Hub destinations and adds the blog only in that strip", async () => {
  const r = setup();
  const home = await r.render("src/app/[locale]/page", {});
  const science = home.querySelector("#science");
  const cards = science.querySelectorAll("a.zv-luxury-card");
  const articles = r.source("src/lib/data/science").scienceArticles.slice(0, 3);
  assert.deepEqual(cards.map(card => card.getAttribute("href")),
    [...articles.map(article => `/science/${article.slug}`), `/blog/${slug}`]);
  articles.forEach((article, index) => assert.equal(cards[index].querySelector("h3").text.trim(), article.title));
  assert.equal(home.querySelectorAll(`a[href="/blog/${slug}"]`).length, 1);
});
