import { createBillingHandler } from './handler.ts';
const secret=Deno.env.get('MANUAL_BILLING_WEBHOOK_SECRET')||'';
Deno.serve(createBillingHandler({secret,apply:async event=>{
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key)throw new Error('Server not configured');
 const result=await fetch(url+'/rest/v1/rpc/apply_manual_billing_event',{method:'POST',headers:{'content-type':'application/json','apikey':key,'authorization':'Bearer '+key},body:JSON.stringify({p_event:event})});
 if(!result.ok)throw new Error('Event rejected');
 return String(await result.json());
}}));
