import assert from "node:assert/strict";
import {test} from "node:test";
import {randomBytes} from "node:crypto";
import {encryptSecret,decryptSecret,decryptIfEncrypted,encryptMoyasarSecret,assertMoyasarEncryptionConfigured} from "../../lib/crypto";
test("dedicated payment encryption leaves existing shipping ciphertext compatible",()=>{
 const old=process.env.ENCRYPTION_KEY, payment=process.env.MOYASAR_ENCRYPTION_KEY;
 try{
 process.env.ENCRYPTION_KEY=randomBytes(32).toString("base64");
 const legacy=encryptSecret("legacy-shipping");
 process.env.MOYASAR_ENCRYPTION_KEY=randomBytes(32).toString("base64");
 const sealed=encryptMoyasarSecret("fixture-payment");
 assert.ok(sealed.startsWith("m1:"));assert.equal(decryptSecret(legacy),"legacy-shipping");assert.equal(decryptSecret(sealed),"fixture-payment");assert.equal(decryptIfEncrypted(sealed),"fixture-payment");
 process.env.ENCRYPTION_KEY="invalid";assert.equal(decryptSecret(sealed),"fixture-payment");assert.throws(()=>decryptSecret(legacy));
 delete process.env.MOYASAR_ENCRYPTION_KEY;assert.throws(assertMoyasarEncryptionConfigured);assert.throws(()=>decryptIfEncrypted(sealed));
 }finally{if(old===undefined)delete process.env.ENCRYPTION_KEY;else process.env.ENCRYPTION_KEY=old;if(payment===undefined)delete process.env.MOYASAR_ENCRYPTION_KEY;else process.env.MOYASAR_ENCRYPTION_KEY=payment;}
});
