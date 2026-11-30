import assert from "node:assert/strict";
import test from "node:test";
import { isPublicMediaUrl } from "../../lib/public-media-url";
import { csvCell } from "../../lib/finance/csv";
test("media links permit normal web URLs and reject unsafe schemes and credentials",()=>{
 for(const url of ["https://example.test/image.webp","http://example.test/photo.jpg","https://example.test/a%20b.png"]) assert.equal(isPublicMediaUrl(url),true);
 for(const url of ["javascript:void(0)","data:text/html,fixture","file:///tmp/photo","blob:https://example.test/id","https://name:password@example.test/a","//example.test/photo","https://example.test/\nphoto"]) assert.equal(isPublicMediaUrl(url),false);
});
test("CSV formula-like text with prefixes remains text, normal numeric cells stay numeric",()=>{
 for(const value of ["=1+1"," +1","  @fixture","\ttext","\ntext","\u200b=1","\ufeff-1","＝1"]) {
  const encoded=csvCell(value);
  assert.ok(encoded.startsWith("'")||encoded.startsWith("\"'"));
 }
 assert.equal(csvCell("تمر سكري"),"تمر سكري");
 assert.equal(csvCell(-12),"-12");
 assert.equal(csvCell({sar:-1234}),"-12.34");
 assert.equal(csvCell('hello, "world"'),'"hello, ""world"""');
});
