const assert = require("node:assert/strict");
const test = require("node:test");
const { previewCspHeaders } = require("../../lib/csp-preview.cjs");

const preview = {
  VERCEL: "1", VERCEL_ENV: "preview",
  VERCEL_GIT_COMMIT_REF: "security/csp-report-only-20261203",
  VERCEL_URL: "bastah-f1xture-mos1985248-dotcom.vercel.app",
};
const [rule] = previewCspHeaders(preview);

test("candidate is report-only, with no violation upload or inline script permission", () => {
  assert.equal(rule.headers[0].key, "Content-Security-Policy-Report-Only");
  assert.match(rule.headers[0].value, /(?:^|; )default-src 'self'(?:;|$)/);
  assert.match(rule.headers[0].value, /(?:^|; )script-src 'self'(?: |;|$)/);
  assert.doesNotMatch(rule.headers[0].value, /unsafe-inline|unsafe-eval|report-uri|report-to/);
});

test("observation applies to the exact isolated deployment only", () => {
  assert.equal(rule.has[0].type, "host");
  const match = new RegExp(`^${rule.has[0].value}$`);
  assert.ok(match.test(preview.VERCEL_URL));
  for (const name of ["bastah-three.vercel.app", "bastah.example.test", "bastah-other-mos1985248-dotcom.vercel.app"])
    assert.ok(!match.test(name));
  for (const settings of [{ VERCEL_ENV: "production" }, { VERCEL_GIT_COMMIT_REF: "main" }, { VERCEL_URL: "bastah-three.vercel.app" }, { VERCEL_URL: undefined }])
    assert.deepEqual(previewCspHeaders({ ...preview, ...settings }), []);
});

test("local instrumentation is opt-in and limited to loopback hosts", () => {
  assert.deepEqual(previewCspHeaders({}), []);
  assert.deepEqual(previewCspHeaders({ BASTAH_LOCAL_CSP_REPORT_ONLY: "1", VERCEL_ENV: "production" }), []);
  const [local] = previewCspHeaders({ BASTAH_LOCAL_CSP_REPORT_ONLY: "1" });
  const match = new RegExp(`^${local.has[0].value}$`);
  assert.ok(match.test("127.0.0.1"));
  assert.ok(match.test("localhost"));
  assert.ok(!match.test("bastah-three.vercel.app"));
});

const { cspPilotEnabled, shouldUsePilotCsp, createPilotCsp } = require("../../lib/csp-preview.cjs");
const pilot = { ...preview, VERCEL_GIT_COMMIT_REF: "security/csp-nonce-pilot-20261203" };
const document = { host: pilot.VERCEL_URL, pathname: "/en/register", method: "GET", isFlight: false, isPrefetch: false };

test("pilot is isolated to HTML documents and exact deployment host", () => {
  assert.equal(cspPilotEnabled(pilot), true);
  assert.equal(cspPilotEnabled(preview), false);
  assert.equal(shouldUsePilotCsp(document, pilot), true);
  for (const change of [{isFlight:true}, {isPrefetch:true}, {method:"POST"}, {pathname:"/"}, {pathname:"/en/register/other"}, {pathname:"/api/auth/me"}, {host:"bastah-three.vercel.app"}]) {
    assert.equal(shouldUsePilotCsp({...document,...change},pilot),false);
  }
  assert.equal(shouldUsePilotCsp(document,{...pilot,VERCEL_ENV:"production"}),false);
  assert.equal(shouldUsePilotCsp({...document,host:"localhost:3000"},{BASTAH_LOCAL_CSP_ENFORCE:"1"}),true);
  assert.equal(shouldUsePilotCsp(document,{BASTAH_LOCAL_CSP_ENFORCE:"1"}),false);
});

test("pilot nonces are independent and deployed script policies do not allow inline or eval", () => {
  const first = createPilotCsp(pilot);
  const second = createPilotCsp(pilot);
  assert.match(first.nonce,/^[A-Za-z0-9+/]{24}$/);
  assert.notEqual(first.nonce,second.nonce);
  assert.ok(first.value.includes(`'nonce-${first.nonce}'`));
  const scripts = first.value.split("; ").find(d=>d.startsWith("script-src "));
  assert.doesNotMatch(scripts,/unsafe-inline|unsafe-eval/);
  assert.match(first.value,/style-src 'self' 'unsafe-inline'/);
  assert.doesNotMatch(createPilotCsp({...pilot,NODE_ENV:"development"}).value,/unsafe-eval/);
});
