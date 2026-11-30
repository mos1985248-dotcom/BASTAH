import assert from "node:assert/strict";
import {test} from "node:test";
import {resolveStoreVideo} from "../../lib/store-video";
test("only known providers are framed, direct files are played, unsafe URLs rejected",()=>{
  assert.equal(resolveStoreVideo("https://youtu.be/dQw4w9WgXcQ")?.src,"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1");
  assert.equal(resolveStoreVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.kind,"embed");
  assert.equal(resolveStoreVideo("https://vimeo.com/123456789/abcdef")?.src,"https://player.vimeo.com/video/123456789?autoplay=1&dnt=1&h=abcdef");
  assert.equal(resolveStoreVideo("https://example.com/video.mp4?token=abc")?.kind,"file");
  assert.equal(resolveStoreVideo("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ")?.kind,"link");
  for(const input of [null,"","javascript:alert(1)","http://example.com/video.mp4","https://user:pass@example.com/video.mp4"]) assert.equal(resolveStoreVideo(input),null);
});
