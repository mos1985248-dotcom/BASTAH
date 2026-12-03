const PROVIDER_STAGE_BRANCH = "security/provider-staging-20261203";
const STAGE_PROJECT = "ixahptcpxctcvsbypofe";

function isProviderStageBranch(env = process.env) {
  return env.VERCEL_GIT_COMMIT_REF === PROVIDER_STAGE_BRANCH;
}

function providerStageHost(env = process.env) {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview" || !isProviderStageBranch(env)) return null;
  const host = env.VERCEL_BRANCH_URL;
  return /^bastah-git-[a-z0-9-]+-mos1985248-dotcom\.vercel\.app$/.test(host ?? "") ? host : null;
}

const isMoyasarTestKey = (value) => typeof value === "string" && /^sk_test_[A-Za-z0-9_-]+$/.test(value);
module.exports = { PROVIDER_STAGE_BRANCH, STAGE_PROJECT, isProviderStageBranch, providerStageHost, isMoyasarTestKey };
