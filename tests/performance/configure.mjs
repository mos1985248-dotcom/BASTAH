import { appendFileSync } from "node:fs";
const remote=process.env.PERF_TARGET==="basta-test";
const local="postgresql://postgres:fixture_only@127.0.0.1:5432/perf_test?schema=bastah_perf_fixture&connection_limit=5";
function normalize(raw,key){
  if(!raw)throw Error(key+" secret missing");
  let u;
  try { u=new URL(raw.trim()); } catch {throw Error(key+" invalid URL");}
  if(!["postgresql:","postgres:"].includes(u.protocol))throw Error(key+" invalid protocol");
  const ref="ixahptcpxctcvsbypofe";
  const direct=u.hostname==="db."+ref+".supabase.co"&&u.username==="postgres";
  const pooled=/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(u.hostname)&&u.username==="postgres."+ref;
  if(!(direct||pooled)||u.pathname!=="/postgres")throw Error(key+" refuses non-test database");
  if(key==="DIRECT_URL"&&u.port!=="5432"&&u.port!=="")throw Error("DIRECT_URL must use session/direct port 5432");
  u.searchParams.set("schema","bastah_perf_fixture");
  u.searchParams.set("sslmode","require");
  if(key==="DATABASE_URL"){
    // Compare with the previous session-mode baseline. Only the verified test
    // Supavisor host can be converted; never transform arbitrary/direct hosts.
    if(!pooled)throw Error("Test runtime requires a verified Supavisor pooler URL");
    u.port="6543";
    u.searchParams.set("pgbouncer","true");
    u.searchParams.set("connection_limit","10");
  }
  if(key==="DATABASE_URL") {
    const current=u.searchParams.get("connection_limit");
    console.log("Test runtime pool limit:", current && /^\\d+$/.test(current) ? current : "Prisma default");
    console.log("Test runtime port:",u.port||"5432");
  }
  const value=u.toString();
  // GitHub Actions masks transformed credentials too, not just the original secrets.
  console.log("::add-mask::"+value);
  if(u.password)console.log("::add-mask::"+u.password);
  return value;
}
process.env.DATABASE_URL=remote?normalize(process.env.TEST_DATABASE_URL,"DATABASE_URL"):local;
process.env.DIRECT_URL=remote?normalize(process.env.TEST_DIRECT_URL,"DIRECT_URL"):local;
await import("./guard.mjs");
appendFileSync(process.env.GITHUB_ENV, "DATABASE_URL="+process.env.DATABASE_URL+"\nDIRECT_URL="+process.env.DIRECT_URL+"\n");
