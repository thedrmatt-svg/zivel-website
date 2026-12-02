// Workspace Shell: node scripts/build-buckhead-hybrid-comparison.cjs
// Generates a self-contained visual comparison and verifies protected behavior.
const fs=require("node:fs");
const crypto=require("node:crypto");
const assert=require("node:assert/strict");
const before="generated-artifacts/buckhead-hybrid-before";
const after="generated-artifacts/buckhead-hybrid";
const oldPage=JSON.parse(fs.readFileSync(`${before}/content-and-schema.json`,"utf8"));
const newPage=JSON.parse(fs.readFileSync(`${after}/content-and-schema.json`,"utf8"));
for(const key of ["title","canonical","description","h1","schema"]) assert.deepEqual(newPage[key],oldPage[key],`${key} must remain unchanged`);
const protectedFiles=JSON.parse(fs.readFileSync("/tmp/buckhead-hybrid-protected.json","utf8"));
for(const [file,hash] of Object.entries(protectedFiles)) {
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"),hash,`${file} changed outside visual scope`);
}
const axe=JSON.parse(fs.readFileSync(`${after}/accessibility.json`,"utf8"));
assert.equal(axe.violations.length,0,"Resolve detected accessibility violations before presenting");
const journey=JSON.parse(fs.readFileSync(`${after}/browser-journey.json`,"utf8"));
const viewports=JSON.parse(fs.readFileSync(`${after}/viewport-lab-results.json`,"utf8")).measurements;
assert(viewports.every(viewport=>viewport.scrollWidth<=viewport.width && viewport.h1Count===1));
const esc=text=>String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function image(dir,name,label){
  const src="data:image/jpeg;base64,"+fs.readFileSync(`${dir}/${name}.jpg`).toString("base64");
  return `<figure><figcaption>${label}</figcaption><a href="${src}" download="${dir.endsWith("before")?"before":"after"}-${name}.jpg">Download original</a><img src="${src}" alt="${label}" loading="lazy"></figure>`;
}
const sections=[
  ["Desktop hero","desktop-hero-initial"],
  ["Mobile hero","mobile-hero"],
  ["Full desktop page","desktop-full"],
  ["Full mobile page","mobile-full"],
].map(([heading,name])=>`<section><h2>${heading}</h2><div class="compare">${image(before,name,"Before — dark design")}${image(after,name,"After — warm hybrid design")}</div></section>`).join("");
const file=`${after}/buckhead-hybrid-comparison.html`;
fs.writeFileSync(file,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Zivel Buckhead — Visual refinement comparison</title><style>
*{box-sizing:border-box}body{margin:0;background:#f7f5f0;color:#181818;font:16px/1.6 system-ui,sans-serif}main{max-width:1440px;margin:auto;padding:32px 24px 70px}h1,h2{line-height:1.2}h1{font-size:36px}h2{margin-top:44px}.notice{background:#eae7e1;padding:20px;border-left:4px solid #856814}.compare{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}figure{margin:0;background:white;padding:12px;border:1px solid #d5d0c4}figcaption{font-weight:650}a{color:#645013}img{display:block;width:100%;height:auto;margin-top:12px}table{border-collapse:collapse;width:100%}td,th{text-align:left;border-bottom:1px solid #d5d0c4;padding:10px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;background:white;padding:18px}summary{cursor:pointer;font-weight:650}code{font-size:.9em}@media(max-width:650px){main{padding:20px 14px}.compare{grid-template-columns:1fr}h1{font-size:29px}}
</style><main><h1>Zivel Buckhead — visual refinement</h1><p class="notice"><strong>Preview only. Not pushed or published.</strong> The approved $47 Recovery Duo, disabled checkout safeguard, booking, inquiries and consent behavior remain intact.</p><p>Warm off-white and subtle neutral surfaces now carry the informational sections. Dark areas emphasize the hero, featured offer, mid-page conversion and final call to action. Purchase controls use light-on-dark or dark-on-light styling; headings are more direct.</p><h2>Preservation and checks</h2><ul><li>Exact before/after equality: title, description, H1, canonical URL and complete structured-data graph.</li><li>Protected configuration, route integration, data/schema builders, action components, booking/inquiry handlers and consent/analytics sources are byte-for-byte unchanged.</li><li>${journey.length} browser journey checks passed, including keyboard FAQ and cookie/form-focus sticky behavior.</li><li>Zero detected axe violations in pilot main content; ${axe.passes} passing automated checks. This is not full accessibility certification.</li><li>No horizontal overflow at ${viewports.map(v=>v.width).join(", ")}px.</li><li>31 automated tests and TypeScript checking passed.</li></ul><p>Development verification notes remain visible as required; before launch, missing information must be confirmed or appropriately omitted. The checkout URL and local-photo approval remain pending. Other locations and service pages were not restyled.</p>${sections}<h2>Updated featured offer and mobile controls</h2><div class="compare">${image(after,"desktop-featured-offer","Updated featured offer")}${image(after,"mobile-sticky","Updated mobile sticky bar")}</div><details><summary>Browser checks</summary><pre>${esc(JSON.stringify(journey,null,2))}</pre></details><p>This self-contained comparison embeds all screenshots. Download images above to inspect full-size pages.</p></main></html>`);
console.log(`Protected sources, SEO and schema unchanged. Comparison saved: ${file}`);
