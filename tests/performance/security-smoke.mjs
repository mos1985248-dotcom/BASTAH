import "./guard.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const base = "http://127.0.0.1:3000";
const fixture = JSON.parse(readFileSync(new URL("./fixture.json", import.meta.url), "utf8"));
const prisma = new PrismaClient();
const cases = [];
async function check(name, path, expected, init = {}) {
  const response = await fetch(base + path, { ...init, redirect: "manual", signal: AbortSignal.timeout(10000) });
  const status = response.status;
  await response.body?.cancel();
  assert.ok(expected.includes(status), name + ": expected " + expected.join("/") + ", received " + status);
  cases.push({ name, status });
  return response.headers;
}
let draft;
try {
  const store = fixture.stores[0];
  assert.ok(store?.id && fixture.products[0]);
  const headers = await check("public catalog", "/api/products?limit=2", [200]);
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.match(headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.match(headers.get("cache-control") ?? "", /public/);
  const filtered = await check("store catalog remains uncached", "/api/products?storeId="+encodeURIComponent(store.id), [200]);
  assert.match(filtered.get("cache-control") ?? "", /private, no-store/);
  const cookieRead = await check("credential-bearing catalog remains uncached", "/api/products?limit=2", [200], {headers:{cookie:"perf_fixture=1"}});
  assert.match(cookieRead.get("cache-control") ?? "", /private, no-store/);
  await check("anonymous seller catalog forbidden", "/api/products?view=seller", [401,403]);
  const home = await check("anonymous homepage", "/", [200]);
  assert.equal(home.get("x-frame-options"), "DENY");
  assert.equal(home.get("x-content-type-options"), "nosniff");
  assert.match(home.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  await check("public active product", "/api/products/" + fixture.products[0], [200]);
  draft = await prisma.product.create({data:{storeId:store.id,nameAr:"Security draft fixture",slug:"security-draft-"+randomUUID(),price:50,quantity:1,status:"DRAFT"}});
  await check("draft product not public", "/api/products/" + draft.id, [404]);
  await check("anonymous order list", "/api/orders", [401,403]);
  await check("anonymous financial ledger", "/api/daftari/entries", [401,403]);
  await check("anonymous subscription", "/api/subscription", [401,403]);
  await check("cross-origin checkout rejected", "/api/checkout/preview", [403], {method:"POST",headers:{origin:"https://foreign.example.invalid","sec-fetch-site":"cross-site","content-type":"application/json"},body:"{}"});
  await check("same-origin checkout still requires authentication", "/api/checkout/preview", [401,403], {method:"POST",headers:{origin:base,"sec-fetch-site":"same-origin","content-type":"application/json"},body:"{}"});
  console.log("HTTP SECURITY SMOKE", JSON.stringify({passed:cases.length,cases}));
} finally {
  if(draft) await prisma.product.delete({where:{id:draft.id}});
  await prisma.$disconnect();
}
