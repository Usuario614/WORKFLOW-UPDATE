require('./register-engine.cjs');const assert=require('node:assert/strict'),crypto=require('node:crypto');const {createBillingHandler}=require('../supabase/functions/manual-billing/handler.ts');
(async()=>{const secret='test-only-'.repeat(5),now=Date.now(),body=JSON.stringify({id:'synthetic-order'}),stamp=String(now),signature=crypto.createHmac('sha256',secret).update(stamp+'.'+body).digest('hex');let calls=0;
const handler=createBillingHandler({secret,now:()=>now,apply:async()=>{calls++;return 'applied';}});const req=(s=signature,t=stamp,b=body)=>new Request('https://example.invalid',{method:'POST',headers:{'x-wfp-timestamp':t,'x-wfp-signature':s},body:b});
assert.equal((await handler(req())).status,200);assert.equal(calls,1);assert.equal((await handler(req('0'.repeat(64)))).status,401);assert.equal((await handler(req(signature,String(now-600000)))).status,401);assert.equal((await handler(req(signature,stamp,body+' '))).status,401);assert.equal(calls,1);
assert.equal((await handler(new Request('https://example.invalid'))).status,405);assert.equal((await createBillingHandler({secret:'',apply:async()=>''})(req())).status,503);
assert.equal((await handler(req(signature,stamp,'x'.repeat(8193)))).status,413);console.log('PASS operator webhook HMAC, timestamp, body tamper, size limit, method and missing configuration');
})().catch(e=>{console.error(e);process.exitCode=1;});
