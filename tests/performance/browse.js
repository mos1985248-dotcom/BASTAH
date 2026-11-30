import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";
import { Rate } from "k6/metrics";
// SharedArray returns a copy of each accessed element. Sharing a single
// giant object and extracting [0] would copy all 1100 entries into every VU.
const stores = new SharedArray("fixture-stores",()=>JSON.parse(open("./fixture.json")).stores);
const products = new SharedArray("fixture-products",()=>JSON.parse(open("./fixture.json")).products);
const base = "http://127.0.0.1:3000";
const count = Number(__ENV.PERF_VUS || "10");
if (![10,100,1000,3000,5000].includes(count)) throw new Error("Invalid stage");
const errors = new Rate("journey_errors");
export const options = {
  stages:count===5000 ? [
    {duration:"60s",target:1000},
    {duration:"60s",target:2500},
    {duration:"90s",target:5000},
    {duration:"180s",target:5000},
    {duration:"45s",target:0}
  ] : count===3000 ? [
    {duration:"60s",target:1000},
    {duration:"90s",target:3000},
    {duration:"180s",target:3000},
    {duration:"45s",target:0}
  ] : [{duration:count===1000?"60s":"20s",target:count},{duration:count===1000?"120s":"60s",target:count},{duration:"20s",target:0}],
  thresholds:{
    http_req_failed:[{threshold:"rate<0.01",abortOnFail:true,delayAbortEval:"20s"}],
    journey_errors:[{threshold:"rate<0.01",abortOnFail:true,delayAbortEval:"20s"}],
    http_req_duration:[{threshold:"p(95)<5000",abortOnFail:true,delayAbortEval:"45s"}],
    "http_req_duration{route:catalog}":["p(95)<3000"],
    "http_req_duration{route:product}":["p(95)<3000"],
    // Report route breakdowns without weakening any original global gate.
    "http_req_duration{route:home}":["p(95)<5000"],
    "http_req_duration{route:store_catalog}":["p(95)<3000"],
    "http_req_failed{route:home}":["rate<0.01"],
    "http_req_failed{route:catalog}":["rate<0.01"],
    "http_req_failed{route:store_catalog}":["rate<0.01"],
    "http_req_failed{route:product}":["rate<0.01"]
  },
  summaryTrendStats:["avg","med","p(90)","p(95)","p(99)","max"],
  discardResponseBodies:true
};
function request(path,route,json=false){
  const res=http.get(base+path,{tags:{route,name:route},timeout:"10s",redirects:0,responseType:json?"text":"none"});
  let ok=check(res,{"HTTP 200":r=>r.status===200});
  if(json&&ok) { try {const data=res.json();ok=route==="product"?Boolean(data.product?.id):Array.isArray(data.products)&&data.products.length>0;} catch {ok=false;} }
  errors.add(!ok);
}
export default function(){
  const store=stores[Math.floor(Math.random()*stores.length)];
  const product=products[Math.floor(Math.random()*products.length)];
  if(Math.random()<0.4) {request("/","home");sleep(1);}
  request("/api/products?sort=popular&limit=20","catalog",true);
  sleep(1+Math.random()*2);
  request("/api/products?storeId="+store.id+"&limit=10","store_catalog",true);
  sleep(1+Math.random()*2);
  request("/api/products/"+product,"product",true);
  sleep(2+Math.random()*3);
}
