// In-memory test double bound only to the loopback interface.
const http=require("node:http");
const mem=new Map();
function execute(command){
  const [verb,...args]=command;
  const name=verb.toUpperCase();
  const [key,value]=args;
  switch(name){
    case "GET": return mem.get(key)??null;
    case "MGET": return args.map(k=>mem.get(k)??null);
    case "SET": if(args.some(a=>typeof a==="string"&&a.toUpperCase()==="NX")&&mem.has(key))return null; mem.set(key,value);return "OK";
    case "INCR": {const n=Number(mem.get(key)??0)+1;mem.set(key,n);return n;}
    case "EXPIRE": return 1;
    case "DEL": return mem.delete(key)?1:0;
    case "EVALSHA": case "EVAL": return args.some(a=>typeof a==="string"&&a.startsWith("ratelimit:public-translation:"))?1:30;
    default: throw Error(name);
  }
}
const encode=(result, base64)=>Array.isArray(result)?result.map(v=>encode(v,base64)):typeof result==="string"&&base64?Buffer.from(result).toString("base64"):result;
http.createServer((req,res)=>{
  let body="";req.on("data",c=>body+=c);req.on("end",()=>{
    try{const command=JSON.parse(body);const enc=req.headers["upstash-encoding"]==="base64";
      const reply=c=>({result:encode(execute(c),enc)});res.setHeader("content-type","application/json");
      res.end(JSON.stringify(Array.isArray(command[0])?command.map(reply):reply(command)));
    }catch(e){console.error(e);res.statusCode=400;res.end(JSON.stringify({error:"Unexpected fixture request"}));}
  })
}).listen(9380,"127.0.0.1",()=>console.log("TRANS_REDIS_READY"));
