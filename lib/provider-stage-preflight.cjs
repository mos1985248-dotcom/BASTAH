const {
  STAGE_PROJECT, isProviderStageBranch, providerStageHost, isMoyasarTestKey,
} = require("./provider-stage-meta.cjs");

function readUrl(value) {
  try { return new URL(value); } catch { return null; }
}

function stageDatabase(value) {
  const u = readUrl(value);
  if (!u || !["postgres:", "postgresql:"].includes(u.protocol) || !u.username || !u.password) return false;
  if (u.hostname === `db.${STAGE_PROJECT}.supabase.co`) return true;
  return /^(?:[a-z0-9-]+\.)+pooler\.supabase\.com$/.test(u.hostname) &&
    u.username === `postgres.${STAGE_PROJECT}`;
}

function stageProjectKey(value, role) {
  try {
    // Legacy JWTs carry a project claim. This is a scope check, not authentication.
    const jwt = value?.split(".");
    if (jwt?.length !== 3 || jwt.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return false;
    const claim = JSON.parse(Buffer.from(jwt[1], "base64url").toString("utf8"));
    return claim.ref === STAGE_PROJECT && claim.role === role;
  } catch { return false; }
}

function stageRedis(env) {
  const expected = env.BASTAH_STAGE_REDIS_HOST;
  const u = readUrl(env.UPSTASH_REDIS_REST_URL);
  return /^[a-z0-9-]+\.upstash\.io$/.test(expected ?? "") &&
    u?.origin === `https://${expected}` && !u.username && !u.password &&
    u.pathname === "/" && !u.search && !u.hash && Boolean(env.UPSTASH_REDIS_REST_TOKEN);
}

function providerStageIssues(env = process.env) {
  const names = [];
  const host = providerStageHost(env);
  if (!host) names.push("Vercel Preview branch hostname");
  if (env.NEXT_PUBLIC_SUPABASE_URL !== `https://${STAGE_PROJECT}.supabase.co`) names.push("NEXT_PUBLIC_SUPABASE_URL (Basta Test)");
  for (const key of ["DATABASE_URL", "DIRECT_URL"]) if (!stageDatabase(env[key])) names.push(`${key} (Basta Test)`);
  if (!stageProjectKey(env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "anon")) names.push("NEXT_PUBLIC_SUPABASE_ANON_KEY (Basta Test legacy anon JWT)");
  if (!stageProjectKey(env.SUPABASE_SERVICE_KEY, "service_role")) names.push("SUPABASE_SERVICE_KEY (Basta Test legacy service_role JWT)");
  if (!host || env.NEXT_PUBLIC_APP_URL !== `https://${host}`) names.push("NEXT_PUBLIC_APP_URL (exact Preview branch origin)");
  if (!host || env.NEXT_PUBLIC_APP_HOST !== host) names.push("NEXT_PUBLIC_APP_HOST (exact Preview branch hostname)");
  if (!stageRedis(env)) names.push("BASTAH_STAGE_REDIS_HOST and dedicated Upstash REST URL/token");
  if (!isMoyasarTestKey(env.PLATFORM_MOYASAR_SECRET_KEY)) names.push("PLATFORM_MOYASAR_SECRET_KEY (test mode)");
  if (!/^[A-Za-z0-9+/]{43}=$/.test(env.MOYASAR_ENCRYPTION_KEY ?? "")) names.push("MOYASAR_ENCRYPTION_KEY (dedicated 32-byte Base64 value)");
  for (const key of ["GUEST_CHECKOUT_ENABLED","NEXT_PUBLIC_GUEST_CHECKOUT_ENABLED","GUEST_MOYASAR_ENABLED","NEXT_PUBLIC_GUEST_MOYASAR_ENABLED"]) {
    if (env[key] !== "true") names.push(key);
  }
  return names;
}

function enforceProviderStageBuild(env = process.env) {
  if (!isProviderStageBranch(env)) return false;
  const issues = providerStageIssues(env);
  // Print control names only. Never print URLs containing credentials or key values.
  if (issues.length) throw new Error("Provider staging build stopped: " + issues.join("; "));
  return true;
}

module.exports = { providerStageIssues, enforceProviderStageBuild };
