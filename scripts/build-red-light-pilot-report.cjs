// Workspace Shell: node scripts/build-red-light-pilot-report.cjs
// Generates a self-contained review document; no network calls.
const fs=require("node:fs");
const path=require("node:path");
const dir="generated-artifacts/buckhead-recovery-duo";
const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const inline=s=>escape(s).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/`(.+?)`/g,"<code>$1</code>");
const lines=fs.readFileSync("docs/buckhead-recovery-duo-pilot.md","utf8").split("\n");
let content="",list=false,table=false;
function close(){if(list){content+="</ul>";list=false;}if(table){content+="</tbody></table></div>";table=false;}}
for(const line of lines) {
  if(!line.trim()){close();continue;}
  const heading=/^(#{1,3}) (.*)/.exec(line);
  if(heading){close();content+=`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;continue;}
  if(line.startsWith("|")){
    if(/^\|[- |]+\|$/.test(line))continue;
    const cells=line.split("|").slice(1,-1);
    if(!table){close();content+='<div class="table"><table><thead><tr>'+cells.map(c=>`<th>${inline(c.trim())}</th>`).join("")+"</tr></thead><tbody>";table=true;}
    else content+="<tr>"+cells.map(c=>`<td>${inline(c.trim())}</td>`).join("")+"</tr>";
    continue;
  }
  const item=/^(?:- |\d+\. )(.*)/.exec(line);
  if(item){if(!list){close();content+="<ul>";list=true;}content+=`<li>${inline(item[1])}</li>`;continue;}
  close();content+=`<p>${inline(line)}</p>`;
}
close();
const shots=[
  ["desktop-hero-initial","Desktop hero — initial cookie notice"],
  ["mobile-hero","Mobile hero"],
  ["desktop-featured-offer","Desktop featured offer"],
  ["mobile-featured-offer","Mobile featured offer"],
  ["mobile-sticky","Mobile sticky purchase and booking controls"],
  ["desktop-full","Full desktop page"],
  ["mobile-full","Full mobile page"],
].map(([name,title])=>{
  const src="data:image/jpeg;base64,"+fs.readFileSync(path.join(dir,`${name}.jpg`)).toString("base64");
  return `<details><summary>${escape(title)}</summary><p><a download="${name}.jpg" href="${src}">Download full-size image</a></p><img loading="lazy" src="${src}" alt="${escape(title)}"></details>`;
}).join("");
const files=["server-html-extraction","browser-journey","accessibility","viewport-lab-results"];
const evidence=files.map(file=>{
  const value=JSON.parse(fs.readFileSync(path.join(dir,file+".json"),"utf8"));
  if(file==="viewport-lab-results")value.environment="Unthrottled desktop Chromium against Next.js development. First navigation includes cold route compilation; later navigations warmed. Not Lighthouse, INP, field data, or production Core Web Vitals.";
  return `<details><summary>${escape(file)}</summary><pre>${escape(JSON.stringify(value,null,2))}</pre></details>`;
}).join("");
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Buckhead Recovery Duo — Preview acceptance report</title><style>
*{box-sizing:border-box}body{margin:0;background:#faf9f5;color:#1b1b1b;font:16px/1.65 system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:32px 24px 80px}h1,h2,h3{line-height:1.2}h1{font-size:36px}h2{margin-top:48px;padding-top:22px;border-top:1px solid #c7b77a}h3{margin-top:30px}code{background:#eee9db;padding:2px 5px;overflow-wrap:anywhere;font-size:.9em}li{margin:9px 0}a{color:#68500b}table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:left;vertical-align:top;border:1px solid #ccc;padding:11px}th{background:#ede6d2}.table{overflow:auto}details{margin:16px 0;border:1px solid #c8c2b1;padding:14px;background:white}summary{font-weight:650;cursor:pointer}details img{display:block;max-width:100%;height:auto}pre{font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f3ef;padding:18px}.status{padding:18px;border-left:4px solid #997919;background:#eee8d6}small{display:block;color:#555}@media(max-width:600px){h1{font-size:29px}main{padding:20px 16px}td,th{min-width:125px}}
</style><main><p class="status"><strong>Preview only — not pushed or published.</strong> Checkout URL and launch approval are still required.</p>${content}<h2>Screenshot evidence</h2><p>Expand each screenshot. Full-page images preserve their original dimensions and can be downloaded.</p>${shots}<h2>Extracted schema and machine-readable evidence</h2>${evidence}<small>This self-contained document includes the screenshot data. It makes no external asset requests.</small></main></html>`;
fs.writeFileSync(path.join(dir,"buckhead-recovery-duo-review.html"),html);
console.log("Generated self-contained report with "+shots.split("<details>").length+" visual sections.");
