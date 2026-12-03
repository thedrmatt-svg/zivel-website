// Workspace Shell: node scripts/capture-red-light-pilot.cjs
// Read-only browser evidence; never submits forms or opens a checkout.
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const WebSocket = require("next/dist/compiled/ws");
const outputArgument=process.argv.find(argument=>argument.startsWith("--output-dir="));
const out = path.resolve(outputArgument ? outputArgument.slice("--output-dir=".length) : "generated-artifacts/buckhead-recovery-duo");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const port = 9327;
const chromium = spawn("chromium", [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu",
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/zivel-pilot-browser-${process.pid}`,
], {stdio:"ignore"});

async function main() {
  fs.mkdirSync(out, {recursive:true});
  let target;
  for(let i=0;i<60;i++) {
    try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:"PUT"})).json(); break; }
    catch { await pause(100); }
  }
  if(!target) throw Error("Chromium did not start");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.once("open",resolve);ws.once("error",reject);});
  let sequence=0;
  const callbacks=new Map();
  ws.on("message",message=>{
    const result=JSON.parse(message.toString());
    if(result.id && callbacks.has(result.id)) {
      const {resolve,reject,timer}=callbacks.get(result.id);clearTimeout(timer);callbacks.delete(result.id);
      if(result.error) reject(Error(JSON.stringify(result.error)));else resolve(result.result);
    }
  });
  function send(method,params={}) {
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      const timer=setTimeout(()=>{callbacks.delete(id);reject(Error(`Timed out: ${method}`));},60000);
      callbacks.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
    });
  }
  async function evaluate(expression) {
    const result=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }
  async function screenshot(name,full=false) {
    const dimensions=await evaluate("({width:innerWidth,height:document.documentElement.scrollHeight})");
    const result=await send("Page.captureScreenshot",{
      format:"jpeg",quality:72,captureBeyondViewport:full,
      ...(full?{clip:{x:0,y:0,width:dimensions.width,height:dimensions.height,scale:1}}:{}),
    });
    fs.writeFileSync(path.join(out,`${name}.jpg`),Buffer.from(result.data,"base64"));
    return dimensions;
  }
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.bringToFront");
  await send("Page.addScriptToEvaluateOnNewDocument",{source:`
    window.__pilotLab={lcp:0,cls:0,longTasks:0};
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__pilotLab.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__pilotLab.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__pilotLab.longTasks+=Math.max(0,e.duration-50);}).observe({type:'longtask',buffered:true});}catch{}
  `});
  const origin=`https://${process.env.REPLIT_DEV_DOMAIN}`;
  const url=`${origin}/locations/georgia/buckhead/offers/red-light-therapy`;
  const results=[];
  const journey=[];
  const journeyOnly=process.argv.includes("--journey-only");
  const trackingOnly=process.argv.includes("--tracking-only");
  for(const width of trackingOnly ? [] : journeyOnly ? [390] : [1440,320,375,390,768,1024]) {
    const height=width>=768?1000:844;
    await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<768});
    await send("Page.navigate",{url});
    for(let i=0;i<120;i++) { if(await evaluate("document.readyState==='complete' && !!document.getElementById('page-title')")) break; await pause(150); }
    await pause(1000);
    if(width===1440) await screenshot("desktop-hero-initial");
    if(width===390) await screenshot("mobile-hero");
    // Dismiss only the normal cookie notice so the sticky bar can be observed.
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Essential only')?.click()`);
    await pause(400);
    const measures=await evaluate(`({
      width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
      mainScrollWidth:document.querySelector('main')?.scrollWidth,
      h1Count:document.querySelectorAll('h1').length,
      heroCta:document.querySelector('main button[disabled]')?.getBoundingClientRect().toJSON(),
      pageHeight:document.documentElement.scrollHeight,
      ...window.__pilotLab,
      navigation:performance.getEntriesByType('navigation').map(n=>({ttfb:n.responseStart-n.requestStart,domContentLoaded:n.domContentLoadedEventEnd,load:n.loadEventEnd}))[0]
    })`);
    results.push(measures);
    if(width===1440) {
      await screenshot("desktop-full",true);
      await evaluate("document.getElementById('recovery-duo').scrollIntoView({block:'start'})");
      await pause(200);await screenshot("desktop-featured-offer");
      await evaluate("scrollTo(0,0)");
      await send("Runtime.evaluate",{expression:fs.readFileSync(require.resolve("axe-core"),"utf8")});
      const axe=await evaluate(`axe.run(document.querySelector('main'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}).then(r=>({violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),passes:r.passes.length,incomplete:r.incomplete.map(i=>i.id)}))`);
      fs.writeFileSync(path.join(out,"accessibility.json"),JSON.stringify(axe,null,2));
      const extracted=await evaluate(`({
        title:document.title,canonical:document.querySelector('link[rel=canonical]')?.href,
        description:document.querySelector('meta[name=description]')?.content,
        h1:document.querySelector('h1')?.innerText,
        schema:JSON.parse(document.getElementById('schema-red-light-pilot').textContent),
        text:document.querySelector('main').innerText,
        links:Array.from(document.querySelectorAll('main a')).map(a=>({label:a.innerText,href:a.href}))
      })`);
      fs.writeFileSync(path.join(out,"content-and-schema.json"),JSON.stringify(extracted,null,2));
    }
    if(width===390) {
      await screenshot("mobile-full",true);
      await evaluate("scrollTo(0,0)");
      await screenshot("mobile-sticky");
      await evaluate("document.getElementById('recovery-duo').scrollIntoView({block:'start'})");
      await pause(200);await screenshot("mobile-featured-offer");
      const pending=await evaluate(`({
        disabled:document.querySelector('main button[disabled]')?.disabled,
        purchaseLinks:Array.from(document.querySelectorAll('main a')).filter(a=>/Purchase/.test(a.textContent)).map(a=>a.href),
        booking:Array.from(document.querySelectorAll('main a')).find(a=>a.textContent.trim()==='Book Your Visit')?.href,
        sticky:document.querySelector('[class*="mobileBar"]')?.getAttribute('aria-hidden'),
        terms:document.querySelector('main a[href="/terms-and-conditions"]')?.href
      })`);
      if(!pending.disabled || pending.purchaseLinks.length || !pending.booking.includes("set_location=11537")) throw Error("CTA verification failed");
      journey.push({test:"Pending purchase, booking and terms destinations",result:pending});
      await evaluate("document.querySelector('#faqs summary').focus()");
      await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Enter",code:"Enter",text:"\r",windowsVirtualKeyCode:13});
      await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
      await pause(150);
      const faqOpen=await evaluate("document.querySelector('#faqs details').open");
      if(!faqOpen) throw Error("FAQ did not open using keyboard");
      journey.push({test:"FAQ opened with keyboard Enter",passed:faqOpen});
      await evaluate(`document.querySelector('main a[href="#inquiry"]').click()`);
      await pause(200);
      await evaluate("document.querySelector('#inquiry input[type=text]')?.focus()");
      await pause(350);
      const inquiry=await evaluate(`({
        hash:location.hash,
        focused:document.activeElement?.id,
        stickyHidden:document.querySelector('[class*="mobileBar"]')?.getAttribute('aria-hidden')
      })`);
      if(inquiry.hash!=="#inquiry" || inquiry.stickyHidden!=="true" || !inquiry.focused) throw Error("Inquiry focus/sticky verification failed");
      journey.push({test:"Existing inquiry navigation; focused field hides mobile bar; no submission",result:inquiry});
      await evaluate(`document.activeElement.blur();document.getElementById('page-title').scrollIntoView();localStorage.removeItem('zivel_cookie_consent')`);
      await send("Page.navigate",{url});
      await pause(2000);
      const cookie=await evaluate(`({
        notice:!!document.querySelector('[aria-label="Cookie notice"]'),
        stickyHidden:document.querySelector('[class*="mobileBar"]')?.getAttribute('aria-hidden')
      })`);
      if(!cookie.notice || cookie.stickyHidden!=="true") throw Error("Cookie notice/sticky overlap verification failed");
      journey.push({test:"Cookie notice suppresses sticky bar",result:cookie});
      await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Essential only')?.click()`);
    }
  }
  if(trackingOnly) {
    const query="?utm_source=meta&utm_medium=paid&utm_campaign=duo-test&utm_content=creative-1&utm_term=recovery&fbclid=fb-test&gclid=google-test&email=not-forwarded";
    await send("Page.navigate",{url:url+query});
    await pause(2500);
    await evaluate(`localStorage.setItem('zivel_cookie_consent','declined');window.__offerEvents=[];window.va=(...args)=>window.__offerEvents.push(args);`);
    await evaluate(`window.dispatchEvent(new Event('zivel:consent-accept'))`);
    const declined=await evaluate("window.__offerEvents.length");
    if(declined!==0) throw Error("Offer analytics fired without accepted consent");
    await evaluate(`localStorage.setItem('zivel_cookie_consent','accepted');window.dispatchEvent(new Event('zivel:consent-accept'));window.dispatchEvent(new Event('zivel:consent-accept'));`);
    const views=await evaluate(`window.__offerEvents.filter(e=>e[1]?.name==='recovery_duo_landing_view')`);
    if(views.length!==1 || views[0][1].data.utm_source!=="meta") throw Error("Consented landing attribution failed");
    await evaluate(`document.addEventListener('click',e=>e.preventDefault(),{once:true});document.querySelector('main a[href*="set_location=11537"]').click()`);
    const click=await evaluate(`({
      events:window.__offerEvents,
      href:document.querySelector('main a[href*="set_location=11537"]').href,
      canonical:document.querySelector('link[rel=canonical]').href
    })`);
    const booked=new URL(click.href);
    for(const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","fbclid","gclid"]) {
      if(!booked.searchParams.has(key)) throw Error("Missing click attribution: "+key);
    }
    if(booked.searchParams.has("email") || booked.searchParams.get("set_location")!=="11537" || click.canonical.includes("?")) throw Error("Attribution leaked or changed identity");
    const formAttribution=await evaluate(`(()=>{
      const form=document.querySelector('#inquiry form');
      const event=new Event('submit',{bubbles:true,cancelable:true});
      event.preventDefault();form.dispatchEvent(event);
      return JSON.parse(form.elements.namedItem('offerAttribution').value);
    })()`);
    if(formAttribution.gclid!=="google-test" || formAttribution.email) throw Error("Inquiry attribution failed");
    const events=await evaluate("window.__offerEvents");
    if(events.some(e=>/purchase_completed|booking_confirmed|inquiry_submitted/.test(e[1]?.name))) throw Error("False conversion event");
    fs.writeFileSync(path.join(out,"campaign-tracking.json"),JSON.stringify({
      declinedEvents:declined,views,click,formAttribution,
      notes:"Captured local analytics calls and canceled click/submit events; no external booking, checkout or inquiry submission occurred."
    },null,2));
    console.log("Consent-aware landing, booking intent, seven campaign fields and canceled inquiry attribution passed.");
  }
  if(!journeyOnly && !trackingOnly) fs.writeFileSync(path.join(out,"viewport-lab-results.json"),JSON.stringify({
    environment:"Local lab capture against a Next.js development server; first navigation includes cold route compilation, later navigations are warmed. Desktop Chromium, no CPU/network throttling. These are not Lighthouse scores, INP measurements, field data, or production Core Web Vitals.",
    measurements:results,
  },null,2));
  if(!trackingOnly) fs.writeFileSync(path.join(out,"browser-journey.json"),JSON.stringify(journey,null,2));
  if(results.some(result=>result.scrollWidth>result.width || result.h1Count!==1 || result.heroCta.bottom>844)) throw Error("Viewport/hero assertion failed");
  console.log(JSON.stringify(results,null,2));
  console.log(`Evidence saved to ${path.relative(process.cwd(),out)}`);
  ws.close();
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>chromium.kill("SIGTERM"));
