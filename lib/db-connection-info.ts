// Do not return or log hostname, username, password or any raw connection string.
export function connectionInfo(raw:string|undefined) {
 try {
  const u=new URL(raw??"");
  if(!["postgres:","postgresql:"].includes(u.protocol))return {kind:"unavailable"};
  const pooler=u.hostname.endsWith(".pooler.supabase.com");
  const port=Number(u.port||5432);
  const limit=u.searchParams.get("connection_limit");
  const timeout=u.searchParams.get("pool_timeout");
  return {kind:pooler?(port===6543?"transaction-pooler":port===5432?"session-pooler":"other-pooler"):"direct-or-other",port,connectionLimit:limit&&/^\d+$/.test(limit)?Number(limit):null,poolTimeout:timeout&&/^\d+$/.test(timeout)?Number(timeout):null,pgbouncer:u.searchParams.get("pgbouncer")==="true"};
 }catch{return {kind:"unavailable"};}
}
