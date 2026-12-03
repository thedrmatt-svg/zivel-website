// Workspace Shell: node scripts/build-offer-architecture-report.cjs
const fs=require("node:fs");
const dir="generated-artifacts/buckhead-offers";
const escape=value=>value.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
const image=name=>`data:image/jpeg;base64,${fs.readFileSync(`${dir}/${name}.jpg`).toString("base64")}`;
const docs=fs.readFileSync("docs/buckhead-offer-architecture.md","utf8");
const route=JSON.parse(fs.readFileSync(`${dir}/route-verification.json`,"utf8"));
const tracking=JSON.parse(fs.readFileSync(`${dir}/campaign-tracking.json`,"utf8"));
const axe=JSON.parse(fs.readFileSync(`${dir}/accessibility.json`,"utf8"));
const widths=JSON.parse(fs.readFileSync(`${dir}/viewport-lab-results.json`,"utf8")).measurements;
if(route.offerStatus!==200 || !route.noindex || axe.violations.length || tracking.declinedEvents!==0 || widths.some(w=>w.scrollWidth>w.width)) throw Error("Acceptance evidence failed");
fs.writeFileSync(`${dir}/buckhead-offer-implementation-report.html`,`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Buckhead advertising funnel — implementation report</title>
<style>body{margin:0;background:#f7f5f0;color:#24231f;font:16px/1.6 system-ui,sans-serif}header{padding:40px max(24px,5vw);background:#111;color:#f7f5f0}header p{max-width:900px;color:#ddd2b6}main{max-width:1400px;padding:32px;margin:auto}.badge{color:#e2c365}.previews{display:grid;grid-template-columns:3fr 1fr;gap:24px;align-items:start}figure{margin:0}img{width:100%;height:auto;border:1px solid #c9be9f}figcaption{margin:10px 0;font-weight:600}details{margin:24px 0;padding:20px;border:1px solid #c9be9f}summary{cursor:pointer;font-weight:600}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.75 system-ui,sans-serif}.summary{padding:24px;border-left:4px solid #9a7620;background:#fffefa;margin:24px 0}@media(max-width:700px){.previews{grid-template-columns:1fr}.mobile{max-width:390px}main{padding:20px}}</style>
</head><body><header><span class="badge">BUCKHEAD • DEVELOPMENT PREVIEW ONLY</span>
<h1>The Recovery Duo has its own advertising URL</h1><p>The approved design is now separate from the regular red light therapy service page. No Git push, publication, live inquiry, booking or payment was performed.</p></header>
<main><section class="summary"><strong>Advertising path</strong><pre>/locations/georgia/buckhead/offers/red-light-therapy</pre><strong>Primary service path — restored</strong><pre>/locations/georgia/buckhead/red-light-therapy</pre><p>Noindex/follow • Not in sitemap or public navigation • $47 red light + compression • Checkout disabled pending verified link</p></section>
<h2>Updated desktop and mobile previews</h2><section class="previews"><figure><img alt="Desktop preview of the Buckhead Recovery Duo offer" src="${image("desktop-hero-initial")}"><figcaption>Desktop — 1440 pixels</figcaption></figure><figure class="mobile"><img alt="Mobile preview of the Buckhead Recovery Duo offer" src="${image("mobile-hero")}"><figcaption>Mobile — 390 pixels</figcaption></figure></section>
<details><summary>Full desktop page</summary><img loading="lazy" alt="Full desktop offer page" src="${image("desktop-full")}"></details>
<details><summary>Full mobile page</summary><figure class="mobile"><img loading="lazy" alt="Full mobile offer page" src="${image("mobile-full")}"></figure></details>
<h2>Implementation and acceptance report</h2><pre>${escape(docs)}</pre>
<details><summary>HTTP and crawler evidence</summary><pre>${escape(JSON.stringify(route,null,2))}</pre></details>
<details><summary>Consent-aware attribution evidence</summary><pre>${escape(JSON.stringify(tracking,null,2))}</pre></details>
</main></body></html>`);
console.log(`${dir}/buckhead-offer-implementation-report.html`);
