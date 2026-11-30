// Read-only test against isolated test project. Never print credentials or raw exception text.
import {PrismaClient} from "@prisma/client";
const ref="ixahptcpxctcvsbypofe";
let base;
try{base=new URL(process.env.TEST_DATABASE_URL??"");}catch{throw new Error("Missing or invalid isolated test connection");}
if(!base.hostname.endsWith(".pooler.supabase.com")||base.username!=="postgres."+ref||base.pathname!=="/postgres")throw new Error("Refusing non-test pooler");
const percentile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.ceil(a.length*p)-1)];
let failed=false;
for(const [mode,port,limit] of [["session","5432","1"],["transaction","6543","1"],["transaction","6543","3"]]){
 const url=new URL(base);url.port=port;url.searchParams.set("connection_limit",limit);url.searchParams.set("pool_timeout","10");url.searchParams.set("connect_timeout","10");url.searchParams.set("sslmode","require");url.searchParams.set("schema","bastah_perf_fixture");if(port==="6543")url.searchParams.set("pgbouncer","true");else url.searchParams.delete("pgbouncer");
 const client=new PrismaClient({datasources:{db:{url:url.toString()}}});
 try{
 const start=performance.now();await client.$connect();const connectMs=performance.now()-start;
 const sequential=[];for(let i=0;i<10;i++){const t=performance.now();await client.$queryRaw`SELECT 1 AS ok`;sequential.push(performance.now()-t);}
 const parallel=[];await Promise.all(Array.from({length:12},async()=>{const t=performance.now();await client.$queryRaw`SELECT 1 AS ok`;parallel.push(performance.now()-t);}));
 const tx=performance.now();await client.$transaction(async(db)=>{await db.$queryRaw`SELECT 1 AS ok`;await db.$queryRaw`SELECT 1 AS ok`;},{timeout:15000});
 console.log(JSON.stringify({mode,limit:Number(limit),connectMs:Math.round(connectMs),serialP50:Math.round(percentile(sequential,.5)),serialP95:Math.round(percentile(sequential,.95)),parallelP95:Math.round(percentile(parallel,.95)),transactionMs:Math.round(performance.now()-tx)}));
 }catch(e){failed=true;console.log(JSON.stringify({mode,limit:Number(limit),error:e?.code??e?.name??"unknown"}));}finally{await client.$disconnect();}
}
if(failed)process.exitCode=1;
