// Operator-only. No bank connection: confirm settlement before constructing an event.
const fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 if(process.argv[3]!=='--confirmed')throw new Error('Usage: node operator/sync-cloud-billing.cjs EVENT.json --confirmed');
 const secret=process.env.WFP_BILLING_SECRET,url=new URL(process.env.WFP_BILLING_URL||'');
 if(!secret||secret.length<32||url.protocol!=='https:'||url.username||url.password)throw new Error('Configure WFP_BILLING_SECRET (32+ chars) and HTTPS WFP_BILLING_URL in the operator environment, never VITE_.');
 const body=fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'');JSON.parse(body);if(Buffer.byteLength(body)>8192)throw new Error('Event too large');
 const stamp=String(Date.now()),signature=crypto.createHmac('sha256',secret).update(stamp+'.'+body).digest('hex');
 const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-wfp-timestamp':stamp,'x-wfp-signature':signature},body});
 if(!response.ok)throw new Error('Billing event was rejected; do not mark the order synchronized.');
 console.log('Cloud billing event:',(await response.json()).status);
})().catch(e=>{console.error(e.message);process.exitCode=1;});

