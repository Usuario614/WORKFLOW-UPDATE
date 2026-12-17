import publicKey from '../config/license-public-key.json';
export interface SignedLicense { payload: { issuer: string; id: string; subject: string; plan: 'agency_pro'|'team_ci'; issuedAt: number; expiresAt: number; }; signature: string; }
function bytes(value: string) { const str=atob(value.replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from(str,c=>c.charCodeAt(0)); }
export async function verifySignedLicense(value: unknown, key: JsonWebKey=publicKey, now=Date.now()): Promise<SignedLicense | null> {
  try {
    const license=value as SignedLicense; const p=license.payload;
    if (!p || p.issuer!=='WorkflowProof' || !['agency_pro','team_ci'].includes(p.plan) || typeof p.id!=='string' || typeof p.subject!=='string'
      || !Number.isSafeInteger(p.issuedAt) || !Number.isSafeInteger(p.expiresAt) || p.issuedAt>now+60000 || p.expiresAt<=now || p.expiresAt<=p.issuedAt || typeof license.signature!=='string') return null;
    const imported=await crypto.subtle.importKey('jwk',key,{name:'Ed25519'},false,['verify']);
    const valid=await crypto.subtle.verify({name:'Ed25519'},imported,bytes(license.signature),new TextEncoder().encode(JSON.stringify(p)));
    return valid?license:null;
  } catch { return null; }
}
export async function currentLocalLicense() { try { return verifySignedLicense(JSON.parse(localStorage.getItem('workflowproof:signed-license:v1')||'null')); } catch { return null; } }
export async function installLocalLicense(text: string) { const license=await verifySignedLicense(JSON.parse(text)); if (!license) throw new Error('License signature, plan or expiry is invalid.'); localStorage.setItem('workflowproof:signed-license:v1',JSON.stringify(license)); return license; }
