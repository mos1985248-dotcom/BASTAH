// Never use production credentials. No secrets are printed.
const ref = "ixahptcpxctcvsbypofe";
const remote = process.env.PERF_TARGET === "basta-test";
for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
  const raw = process.env[key];
  if (!raw) throw Error(key + " is missing");
  const u = new URL(raw);
  const local = ["localhost", "127.0.0.1"].includes(u.hostname) && u.pathname === "/perf_test";
  const direct = u.hostname === "db." + ref + ".supabase.co" && u.username === "postgres";
  const pooled = /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(u.hostname) && u.username === "postgres." + ref;
  if (remote ? !(direct || pooled) : !local) throw Error(key + ": refused non-test database");
  if (u.searchParams.get("schema") !== "bastah_perf_fixture") throw Error(key + ": dedicated fixture schema required");
  if (remote && u.searchParams.get("sslmode") !== "require") throw Error(key + ": sslmode=require required");
}
console.log("Verified database target:", remote ? "basta-test" : "disposable local PostgreSQL");
