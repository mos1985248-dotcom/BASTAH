// Node preloader only for the disposable public translation browser fixture.
const assert=require("node:assert/strict");
const db=new URL(process.env.DATABASE_URL);
assert.equal(db.hostname,"127.0.0.1");
assert.equal(db.pathname,"/translation_test");
assert.equal(process.env.MUNIRA_OPENROUTER_API_KEY,"fixture-only");
const realFetch=global.fetch;
global.fetch=async (input, init)=>{
  const url=new URL(typeof input==="string" ? input : input.url||input.href,"http://localhost");
  if(url.hostname!=="openrouter.ai")return realFetch(input,init);
  if(process.env.MUNIRA_OPENROUTER_API_KEY!=="fixture-only")throw new Error("Not an isolated translation fixture");
  const model="fixture/translation:free";
  if(url.pathname==="/api/v1/models")return Response.json({data:[{id:model,pricing:{prompt:"0",completion:"0",request:"0"}}]});
  if(url.pathname==="/api/v1/key")return Response.json({data:{is_free_tier:true,is_management_key:false}});
  if(url.pathname!=="/api/v1/chat/completions")throw new Error("Unexpected provider path");
  const messages=JSON.parse(init.body).messages;
  const payload=JSON.parse(messages.find(item=>item.role==="user").content);
  const result={};
  for(const entry of payload.fields){
    const english={
      "نبذة البسطة الاختبارية":"Fixture stall bio",
      "قصة البسطة الاختبارية":"Fixture stall story",
      "اسم منتج الحرفة":"Craft product fixture",
      "وصف منتج الحرفة":"Craft product excerpt",
      "النبذة الجديدة للاختبار":"Updated fixture stall bio",
    }[entry.ar];
    if(!english)throw new Error("Unexpected or non-public source submitted to test provider");
    result[entry.id]=english;
  }
  return Response.json({choices:[{message:{content:JSON.stringify({translations:result})}}],usage:{cost:0,prompt_tokens:80,completion_tokens:25}});
};
