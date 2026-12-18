require('./register-engine.cjs');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {verifySignedLicense}=require('../src/lib/licenses.ts');const {RULES}=require('../src/engine/rules.ts');const {controlReferences}=require('../src/engine/controlReferences.ts');
(async()=>{
assert.equal(RULES.length,60);assert.deepEqual(Object.keys(controlReferences).sort(),RULES.map(r=>r.id).sort());
const {privateKey,publicKey}=crypto.generateKeyPairSync('ed25519');const key=publicKey.export({format:'jwk'}),now=Date.now();
const payload={issuer:'WorkflowProof',id:'synthetic',subject:'synthetic-customer',plan:'agency_pro',issuedAt:now-1000,expiresAt:now+60000};
const license={payload,signature:crypto.sign(null,Buffer.from(JSON.stringify(payload)),privateKey).toString('base64url')};
assert.ok(await verifySignedLicense(license,key));assert.equal(await verifySignedLicense(license,key,now+120000),null);
assert.equal(await verifySignedLicense({...license,payload:{...payload,plan:'team_ci'}},key),null);
assert.equal(await verifySignedLicense(license,crypto.generateKeyPairSync('ed25519').publicKey.export({format:'jwk'})),null);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wfp-sale-'));try{
fs.mkdirSync(path.join(temp,'nested'));const wf={name:'PRIVATE_SENTINEL',nodes:[{id:'1',name:'Private trigger',type:'n8n-nodes-base.manualTrigger',position:[0,0],parameters:{}}],connections:{}};
fs.writeFileSync(path.join(temp,'a.json'),JSON.stringify(wf));fs.writeFileSync(path.join(temp,'nested','b.json'),JSON.stringify(wf));
const cli=path.join(__dirname,'audit-workflow.cjs'),run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
let result=run(temp,'--summary-only');assert.ok([0,1].includes(result.status));assert.equal(JSON.parse(result.stdout).workflowCount,2);assert.ok(!result.stdout.includes('PRIVATE_SENTINEL'));assert.ok(!result.stdout.includes('a.json'));
result=run(temp);assert.equal(JSON.parse(result.stdout).reports.length,2);
fs.writeFileSync(path.join(temp,'broken.json'),'BROKEN_PRIVATE_SENTINEL');result=run(temp,'--summary-only');assert.equal(result.status,2);assert.equal(result.stdout,'');assert.ok(!result.stderr.includes('PRIVATE_SENTINEL'));
result=run(temp,'--commercial');assert.equal(result.status,2);
}finally{fs.rmSync(temp,{recursive:true});}
console.log('PASS signed license verification/expiry/tamper/wrong key, all 60 reference classifications, recursive CLI and private summary failures');
})().catch(e=>{console.error(e);process.exitCode=1;});
