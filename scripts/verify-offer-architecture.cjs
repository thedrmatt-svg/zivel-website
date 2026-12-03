// Workspace Shell: node scripts/verify-offer-architecture.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const origin = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const base = "/locations/georgia/buckhead";
async function read(path, agent="Googlebot") {
  const response=await fetch(`${origin}${path}`,{headers:{"User-Agent":agent}});
  return {status:response.status,html:await response.text()};
}
async function main() {
  const offer=await read(`${base}/offers/red-light-therapy?utm_source=verification&gclid=test`);
  assert.equal(offer.status,200);
  assert.match(offer.html,/<meta name="robots" content="noindex, follow"/);
  assert.match(offer.html,/<meta name="googlebot" content="noindex, follow"/);
  assert.match(offer.html,/<link rel="canonical" href="https:\/\/www.zivel.com\/locations\/georgia\/buckhead\/offers\/red-light-therapy"/);
  for(const agent of ["AdsBot-Google","facebookexternalhit/1.1"]) assert.equal((await read(`${base}/offers/red-light-therapy`,agent)).status,200);
  const primary=await read(`${base}/red-light-therapy`);
  assert.equal(primary.status,200);
  assert(!primary.html.includes('id="schema-red-light-pilot"'));
  assert(!primary.html.includes("The Recovery Duo"));
  assert.match(primary.html,/<meta name="robots" content="index, follow"/);
  assert.match(primary.html,/<link rel="canonical" href="https:\/\/www.zivel.com\/locations\/georgia\/buckhead\/red-light-therapy"/);
  const sitemap=await read("/sitemap.xml");
  assert.equal(sitemap.status,200);
  assert(!sitemap.html.includes("/offers/"));
  assert(sitemap.html.includes(`https://www.zivel.com${base}/red-light-therapy`));
  const robots=await read("/robots.txt");
  assert.equal(robots.status,200);
  assert(!robots.html.includes("/offers"));
  const disabled=[];
  for(const path of [
    "/locations/louisiana/metairie/offers/red-light-therapy",
    "/locations/florida/coral-gables/offers/red-light-therapy",
    `${base}/offers/cryotherapy`,`${base}/offers/red-light-therapy/test-campaign`,
  ]) {
    const result=await read(path);
    assert.equal(result.status,404,path);disabled.push({path,status:result.status});
  }
  const publicPages=[];
  for(const path of [base,`${base}/red-light-therapy`,"/services/red-light-therapy","/locations"]) {
    const result=await read(path);
    assert.equal(result.status,200);
    assert(!/href="[^"]*\/offers\//.test(result.html),path);publicPages.push(path);
  }
  const report={offerStatus:offer.status,primaryStatus:primary.status,noindex:true,cleanCanonical:true,
    primaryIndexable:true,primaryInSitemap:true,offerExcludedFromSitemap:true,crawlersAllowed:true,
    publicPagesWithoutOfferLinks:publicPages,disabled};
  fs.mkdirSync("generated-artifacts/buckhead-offers",{recursive:true});
  fs.writeFileSync("generated-artifacts/buckhead-offers/route-verification.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
