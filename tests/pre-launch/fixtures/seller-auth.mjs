// Disposable local stand-in for Supabase Auth only. Product, stall, terms and profile
// endpoints remain the real application handlers backed by a local test database.
import assert from "node:assert/strict";
import http from "node:http";
import { randomUUID } from "node:crypto";

const db=new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,"127.0.0.1");
assert.equal(db.pathname,"/seller_setup_test");
const origin="http://localhost:3000";
const sessions=new Map();
const profiles=new Map();

async function body(request){
  const chunks=[];
  for await(const chunk of request)chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString()||"{}");
}
function session(user){
  const now=Math.floor(Date.now()/1000);
  const claims=Buffer.from(JSON.stringify({sub:user.id,aud:"authenticated",exp:now+3600,iat:now})).toString("base64url");
  const access_token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."+claims+".fixture";
  sessions.set(access_token,user);
  return {access_token,refresh_token:"fixture-refresh",token_type:"bearer",expires_in:3600,user};
}

http.createServer(async(request,response)=>{
  const send=(code,data)=>{response.statusCode=code;response.end(data===undefined?undefined:JSON.stringify(data));};
  response.setHeader("Content-Type","application/json");
  response.setHeader("Access-Control-Allow-Origin",origin);
  response.setHeader("Access-Control-Allow-Headers","apikey,authorization,content-type,x-client-info,x-supabase-api-version");
  response.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");
  if(request.method==="OPTIONS")return send(204);
  const url=new URL(request.url, "http://127.0.0.1:54321");
  if(url.pathname==="/auth/v1/signup"&&request.method==="POST"){
    const {email,data}=await body(request);
    if(typeof email!=="string"||!email.endsWith("@example.test"))return send(400,{message:"Fixture only"});
    const user={id:randomUUID(),email,aud:"authenticated",role:"authenticated",email_confirmed_at:new Date().toISOString(),
      app_metadata:{provider:"email",providers:["email"]},user_metadata:data||{},created_at:new Date().toISOString()};
    profiles.set(email,user);
    return send(200,session(user));
  }
  if(url.pathname==="/auth/v1/token"&&request.method==="POST"){
    const {email}=await body(request);
    const user=profiles.get(email);
    return user?send(200,session(user)):send(400,{message:"Unknown fixture"});
  }
  if(url.pathname==="/auth/v1/user"){
    const user=sessions.get(request.headers.authorization?.replace(/^Bearer /,""));
    return user?send(200,user):send(401,{message:"Fixture session missing"});
  }
  if(url.pathname==="/auth/v1/logout")return send(204);
  return send(404,{message:"Unknown fixture endpoint"});
}).listen(54321,"127.0.0.1",()=>console.log("SELLER_AUTH_READY"));
