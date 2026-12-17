// Receives signed events from the merchant operator, never directly from a bank.
interface Options { secret: string; apply: (event: unknown) => Promise<string>; now?: () => number; }
export function createBillingHandler({secret,apply,now=Date.now}: Options) {
  return async (req: Request): Promise<Response> => {
    const reply=(status:number,message:string)=>new Response(JSON.stringify({status:message}),{status,headers:{'content-type':'application/json'}});
    if(req.method!=='POST')return reply(405,'method_not_allowed');
    if(secret.length<32)return reply(503,'not_configured');
    const stamp=req.headers.get('x-wfp-timestamp')||'',signature=req.headers.get('x-wfp-signature')||'';
    if(!/^\d{13}$/.test(stamp)||Math.abs(now()-Number(stamp))>300000||!/^[a-f0-9]{64}$/.test(signature))return reply(401,'unauthorized');
    let body='';try{const reader=req.body?.getReader();if(!reader)return reply(400,'invalid_request');const chunks:Uint8Array[]=[];let total=0;
      while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>8192){await reader.cancel();return reply(413,'request_too_large');}chunks.push(value);}
      const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}body=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    }catch{return reply(400,'invalid_request');}
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
    const valid=await crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g)!,h=>parseInt(h,16)),new TextEncoder().encode(stamp+'.'+body));
    if(!valid)return reply(401,'unauthorized');
    let event:unknown;try{event=JSON.parse(body);}catch{return reply(400,'invalid_json');}
    try{return reply(200,await apply(event));}catch{return reply(422,'event_rejected');}
  };
}

