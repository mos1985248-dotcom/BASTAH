const assert = require("node:assert/strict");
const test = require("node:test");
const { PROVIDER_STAGE_BRANCH, STAGE_PROJECT } = require("../../lib/provider-stage-meta.cjs");
const { enforceProviderStageBuild, providerStageIssues } = require("../../lib/provider-stage-preflight.cjs");
const { shouldUsePilotCsp } = require("../../lib/csp-preview.cjs");

const jwt = (role, ref = STAGE_PROJECT) =>
  "fixture." + Buffer.from(JSON.stringify({role, ref})).toString("base64url") + ".fixture";
const host = "bastah-git-security-provider-staging-example-mos1985248-dotcom.vercel.app";
const stage = {
  VERCEL: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: PROVIDER_STAGE_BRANCH, VERCEL_BRANCH_URL: host,
  NEXT_PUBLIC_SUPABASE_URL: `https://${STAGE_PROJECT}.supabase.co`,
  DATABASE_URL: `postgresql://postgres.${STAGE_PROJECT}:fake-only@aws-0-region.pooler.supabase.com:6543/postgres?sslmode=require`,
  DIRECT_URL: `postgresql://postgres:fake-only@db.${STAGE_PROJECT}.supabase.co:5432/postgres?sslmode=require`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt("anon"), SUPABASE_SERVICE_KEY: jwt("service_role"),
  NEXT_PUBLIC_APP_URL: `https://${host}`, NEXT_PUBLIC_APP_HOST: host,
  BASTAH_STAGE_REDIS_HOST: "fixture-qa.upstash.io", UPSTASH_REDIS_REST_URL: "https://fixture-qa.upstash.io", UPSTASH_REDIS_REST_TOKEN: "fixture-only",
  PLATFORM_MOYASAR_SECRET_KEY: "sk_test_fixture_only",
  MOYASAR_ENCRYPTION_KEY: Buffer.alloc(32,7).toString("base64"),
  GUEST_CHECKOUT_ENABLED: "true", NEXT_PUBLIC_GUEST_CHECKOUT_ENABLED: "true",
  GUEST_MOYASAR_ENABLED: "true", NEXT_PUBLIC_GUEST_MOYASAR_ENABLED: "true",
};

test("dedicated Preview branch requires all the sandbox configuration", () => {
  assert.deepEqual(providerStageIssues(stage), []);
  assert.equal(enforceProviderStageBuild(stage), true);
  for (const key of ["DATABASE_URL","DIRECT_URL","NEXT_PUBLIC_SUPABASE_URL","SUPABASE_SERVICE_KEY","UPSTASH_REDIS_REST_TOKEN","PLATFORM_MOYASAR_SECRET_KEY","GUEST_MOYASAR_ENABLED"]) {
    assert.throws(()=>enforceProviderStageBuild({...stage,[key]:undefined}),/Provider staging build stopped/);
  }
  assert.throws(()=>enforceProviderStageBuild({...stage,VERCEL_ENV:"production"}),/Preview branch hostname/);
  assert.equal(enforceProviderStageBuild({...stage,VERCEL_GIT_COMMIT_REF:"main",VERCEL_ENV:"production"}),false);
});

test("reject foreign projects, browser keys in server role, and production callback origins", () => {
  assert.throws(()=>enforceProviderStageBuild({...stage,DATABASE_URL:"postgresql://postgres.other:do_not_log@aws-0-region.pooler.supabase.com:6543/postgres"}),/DATABASE_URL/);
  assert.throws(()=>enforceProviderStageBuild({...stage,DIRECT_URL:"postgresql://postgres:do_not_log@db.other.supabase.co:5432/postgres"}),/DIRECT_URL/);
  assert.throws(()=>enforceProviderStageBuild({...stage,SUPABASE_SERVICE_KEY:jwt("anon")}),/SUPABASE_SERVICE_KEY/);
  assert.throws(()=>enforceProviderStageBuild({...stage,NEXT_PUBLIC_SUPABASE_ANON_KEY:jwt("anon","other")}),/NEXT_PUBLIC_SUPABASE_ANON_KEY/);
  assert.throws(()=>enforceProviderStageBuild({...stage,NEXT_PUBLIC_APP_URL:"https://bastah-three.vercel.app"}),/NEXT_PUBLIC_APP_URL/);
  assert.throws(()=>enforceProviderStageBuild({...stage,UPSTASH_REDIS_REST_URL:"https://foreign.upstash.io"}),/dedicated Upstash/);
});

test("test-key refusal never emits a key or connection secret", () => {
  assert.throws(()=>enforceProviderStageBuild({...stage,PLATFORM_MOYASAR_SECRET_KEY:"sk_live_do_not_log",DIRECT_URL:"postgresql://u:do_not_log@other.example.test/postgres"}), error => {
    assert.match(error.message,/PLATFORM_MOYASAR_SECRET_KEY/);
    assert.match(error.message,/DIRECT_URL/);
    assert.doesNotMatch(error.message,/do_not_log|other\.example\.test/);
    return true;
  });
});

test("CSP nonce remains limited to the canonical staging branch host", () => {
  const request={host,pathname:"/en/register",method:"GET",isFlight:false,isPrefetch:false};
  assert.equal(shouldUsePilotCsp(request,stage),true);
  assert.equal(shouldUsePilotCsp({...request,host:"bastah-three.vercel.app"},stage),false);
  assert.equal(shouldUsePilotCsp({...request,pathname:"/"},stage),false);
});
