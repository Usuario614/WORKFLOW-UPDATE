const crypto=require('node:crypto');const fs=require('node:fs');const key=require('../src/config/license-public-key.json');
function checkLicense(file,plan='team_ci'){
 try{const l=JSON.parse(fs.readFileSync(file,'utf8')),p=l.payload,now=Date.now();
 if(p.issuer!=='WorkflowProof'||p.plan!==plan||!Number.isSafeInteger(p.expiresAt)||p.expiresAt<=now||!Number.isSafeInteger(p.issuedAt)||p.issuedAt>now+60000||p.expiresAt<=p.issuedAt)return false;
 return crypto.verify(null,Buffer.from(JSON.stringify(p)),crypto.createPublicKey({key,format:'jwk'}),Buffer.from(l.signature,'base64url'));
 }catch{return false;}
}
module.exports={checkLicense};
