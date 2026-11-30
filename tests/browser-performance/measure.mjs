import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import "../performance/guard.mjs";
if(process.env.PERF_TARGET!=="local") throw Error("Browser baseline requires disposable local DB");
const base="http://127.0.0.1:3000";
const fixture=JSON.parse(readFileSync("tests/performance/fixture.json","utf8"));
const id=fixture.products[0];
if(typeof id!=="string"||!/^c[a-z0-9]+$/.test(id))throw Error("Invalid product fixture");
const routes=[["home","/"],["market","/marketplace"],["product","/products/"+id]];
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
const rows=[];
for(const [name,path] of routes){
  const url=base+path;
  console.log("Starting browser audits:",name,url);
  // Use a fresh connection for each preflight. A synchronous Lighthouse child
  // can leave an idle Undici keep-alive socket stale between page audits.
  const status=execFileSync("curl",["--silent","--show-error","--fail","--connect-timeout","5","--max-time","20","--retry","2","--retry-delay","1","--retry-connrefused","--header","Connection: close","--output","/dev/null","--write-out","%{http_code}",url],{encoding:"utf8",timeout:70000}).trim();
  if(status!=="200")throw Error(name+" HTTP "+status);
  const samples=[];
  for(let i=1;i<=3;i++){
    console.log("Lighthouse sample:",name,i);
    const output="browser-results/"+name+"-"+i+".json";
    execFileSync(process.env.LIGHTHOUSE_BIN,[url,"--only-categories=performance","--form-factor=mobile","--throttling-method=simulate","--chrome-flags=--headless --no-sandbox","--output=json","--output-path="+output,"--quiet"],{stdio:"inherit",timeout:180000});
    const r=JSON.parse(readFileSync(output,"utf8"));
    const finalUrl=r.finalDisplayedUrl??r.finalUrl;
    if(r.runtimeError||typeof finalUrl!=="string"||new URL(finalUrl).origin!==base||r.audits?.["http-status-code"]?.score===0){
      console.error(JSON.stringify({page:name,error:r.runtimeError?.code??null,finalUrl,httpStatusAudit:r.audits?.["http-status-code"]?.score??null}));
      throw Error(name+" invalid browser report");
    }
    const n=key=>{const x=r.audits[key]?.numericValue;if(!Number.isFinite(x))throw Error("Missing "+key);return x;};
    samples.push({score:r.categories.performance.score*100,lcp:n("largest-contentful-paint"),fcp:n("first-contentful-paint"),tbt:n("total-blocking-time"),cls:n("cumulative-layout-shift"),speedIndex:n("speed-index")});
    console.log(JSON.stringify({page:name,sample:i,...samples[samples.length-1]}));
    const resources=r.audits["resource-summary"]?.details?.items??[];
    const lcp=r.audits["largest-contentful-paint-element"]?.details?.items??[];
    const insights=["lcp-breakdown-insight","lcp-discovery-insight","render-blocking-insight","image-delivery-insight","third-parties-insight"];
    const summarize=(v,depth=0)=>{
      if(depth>5||v==null)return undefined;
      if(Array.isArray(v))return v.slice(0,8).map(x=>summarize(x,depth+1));
      if(typeof v!=="object")return typeof v==="string"?v.slice(0,200):v;
      return Object.fromEntries(Object.entries(v).filter(([k])=>!["snippet","path","html","screenshot","data"].includes(k)).slice(0,16).map(([k,x])=>[k,summarize(x,depth+1)]));
    };
    if(i===1)console.log(JSON.stringify({page:name,insights:insights.map(key=>({key,details:summarize(r.audits[key]?.details)}))}));
    console.log(JSON.stringify({page:name,sample:i,resources:resources.map(x=>({type:x.resourceType,count:x.requestCount,bytes:x.transferSize})),lcpElement:lcp[0]?.node?.selector??null}));

  }
  const m=Object.fromEntries(Object.keys(samples[0]).map(k=>[k,median(samples.map(x=>x[k]))]));
  rows.push({name,...m,meetsLabTargets:m.lcp<=2500&&m.tbt<=200&&m.cls<=0.1&&m.speedIndex<=5000,samples});
  writeFileSync("browser-results/partial-summary.json",JSON.stringify(rows,null,2));
}
writeFileSync("browser-results/summary.json",JSON.stringify(rows,null,2));
const fmt=x=>Math.round(x);
const report=["## Mobile lab baseline — isolated localhost","Median of 3 simulated mobile Lighthouse runs per page. Not real-user measurements or production Vercel latency.","","| Page | Score | FCP ms | LCP ms | TBT ms | CLS | Speed Index ms | Lab targets |","|---|---:|---:|---:|---:|---:|---:|---|",...rows.map(x=>"| "+[x.name,fmt(x.score),fmt(x.fcp),fmt(x.lcp),fmt(x.tbt),x.cls.toFixed(3),fmt(x.speedIndex),x.meetsLabTargets?"PASS":"NEEDS IMPROVEMENT"].join(" | ")+" |"),"","LCP <= 2500 ms, TBT <= 200 ms, CLS <= 0.10, Speed Index <= 5000 ms. Speed Index is not full page-load completion. Browser audit completes even if performance targets fail; the report marks failures explicitly."].join("\n");
console.log(report);
if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+"\n");
