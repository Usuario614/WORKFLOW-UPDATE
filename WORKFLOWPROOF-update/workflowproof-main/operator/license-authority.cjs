const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const root=path.join(__dirname,'..'); const keyFile=path.join(__dirname,'private','license-private.pem');
function args(argv){const out={};for(let i=0;i<argv.length;i++){if(argv[i].startsWith('--')){const k=argv[i].slice(2);out[k]=argv[i+1]&&!argv[i+1].startsWith('--')?argv[++i]:true;}}return out;}
const command=process.argv[2],options=args(process.argv.slice(3));
try{
 if(command==='init'){
  if(fs.existsSync(keyFile))throw new Error('Authority already exists; private key was preserved.');
  const {privateKey,publicKey}=crypto.generateKeyPairSync('ed25519');fs.mkdirSync(path.dirname(keyFile),{recursive:true});
  fs.writeFileSync(keyFile,privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600,flag:'wx'});
  fs.writeFileSync(path.join(root,'src/config/license-public-key.json'),JSON.stringify(publicKey.export({format:'jwk'}),null,2)+'\n');
  console.log('Authority initialized. Keep operator/private offline and private. Rebuild before issuing licenses.');
 }else if(command==='issue'){
  if(!['agency_pro','team_ci'].includes(options.plan)||typeof options.subject!=='string'||typeof options['payment-reference']!=='string'||options.confirmed!==true||typeof options.out!=='string')throw new Error('Usage: issue --plan agency_pro|team_ci --subject CUSTOMER-ID --payment-reference SETTLED-REFERENCE --confirmed --out FILE [--days 30]');
  const days=Number(options.days||30);if(!Number.isInteger(days)||days<1||days>366)throw new Error('Days must be 1..366.');
  const now=Date.now();const payload={issuer:'WorkflowProof',id:crypto.randomUUID(),subject:options.subject,plan:options.plan,issuedAt:now,expiresAt:now+days*86400000};
  const signature=crypto.sign(null,Buffer.from(JSON.stringify(payload)),fs.readFileSync(keyFile)).toString('base64url');
  fs.writeFileSync(path.resolve(options.out),JSON.stringify({payload,signature},null,2)+'\n',{flag:'wx'});
  fs.mkdirSync(path.join(root,'data-room/private'),{recursive:true});
  fs.appendFileSync(path.join(root,'data-room/private/issued-licenses.jsonl'),JSON.stringify({id:payload.id,subject:options.subject,plan:options.plan,paymentReference:options['payment-reference'],verifiedByOperator:true,issuedAt:now,expiresAt:payload.expiresAt})+'\n');
  console.log('Signed license issued. This command records the operator confirmation; it does not contact the bank.');
 }else throw new Error('Commands: init | issue. Private keys and customer ledger must never be distributed.');
}catch(error){console.error(error.message);process.exitCode=1;}
