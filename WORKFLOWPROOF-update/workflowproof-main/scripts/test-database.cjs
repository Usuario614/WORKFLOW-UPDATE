const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const root = path.join(__dirname,'..');
const userA = '11111111-1111-4111-8111-111111111111';
const userB = '22222222-2222-4222-8222-222222222222';
const read = p => fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const migration = read(path.join(root,'supabase/migrations/20261217_release_hardening.sql'));
const save = 'select public.save_scan_report($1,$2,$3,$4::jsonb) as result';
const args = ['Synthetic workflow','synthetic.json',90,'{"issues":[]}'];
async function setup() {
  const db=new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth,public to anon,authenticated,service_role;
    grant execute on function auth.uid() to anon,authenticated,service_role;`);
  return db;
}
async function as(db,role,user,fn) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user || '']);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
async function reject(promise,pattern) { await assert.rejects(promise,pattern); }
async function testScenario(name,initial) {
  const db=await setup();
  try {
    await db.exec(initial);
    if(name==='kit') await db.exec("insert into public.waitlist(email,plan_interest) values('legacy@example.invalid','agency_pro')");
    await db.exec(migration);
    await db.exec(migration); // Reapplication must not lose data or reset credits.
    if(name==='kit') {
      assert.equal((await db.query('select count(*)::int as n from public.waitlist_legacy_20261217')).rows[0].n,1);
      assert.equal((await db.query('select count(*)::int as n from public.waitlist')).rows[0].n,0);
    }
    await db.query('insert into auth.users(id) values($1),($2)',[userA,userB]);
    await as(db,'anon',null,async()=>{
      await reject(db.query('select * from public.waitlist'),/permission denied/i);
      await reject(db.query('select * from public.funnel_daily_counts'),/permission denied/i);
      await reject(db.query("select public.record_funnel_event('PRIVATE_WORKFLOW')"),/INVALID_EVENT/);
      await db.query("select public.record_funnel_event('workflow_scanned')");
      await reject(db.query('select public.join_agency_waitlist($1,$2)',['valid@example.invalid',false]),/INVALID_WAITLIST_REQUEST/);
      await db.query('select public.join_agency_waitlist($1,$2)',['VALID@example.invalid',true]);
      await db.query('select public.join_agency_waitlist($1,$2)',['valid@example.invalid',true]);
      await reject(db.query(save,args),/permission denied|AUTH_REQUIRED/i);
    });
    assert.equal((await db.query('select count(*)::int as n from public.waitlist')).rows[0].n,1);
    assert.equal((await db.query('select total::int as n from public.funnel_daily_counts')).rows[0].n,1);
    await as(db,'authenticated',userA,async()=>{
      assert.equal((await db.query('select * from public.profiles')).rows.length,1);
      await reject(db.query("update public.profiles set plan='agency_pro' where id=$1",[userA]),/permission denied/i);
      await reject(db.query("update public.profiles set agency_name='Bypass' where id=$1",[userA]),/permission denied/i);
      await db.query('select public.update_agency_branding($1,$2)',['Test agency','']);
      await reject(db.query("select public.set_billing_subscription($1,'manual','customer','sub','agency_pro','active',now()+interval '1 month')",[userA]),/permission denied/i);
      const first=(await db.query(save,args)).rows[0].result;
      assert.equal(first.remaining,1); assert.equal(first.paid,false);
      await db.query(save,args);
      await reject(db.query(save,args),/NO_FREE_SCANS/);
      assert.equal((await db.query('select count(*)::int as n from public.scan_reports')).rows[0].n,2);
    });
    await as(db,'authenticated',userB,async()=>{
      assert.equal((await db.query('select count(*)::int as n from public.scan_reports')).rows[0].n,0);
      await reject(db.query(save,['w','f',101,'{}']),/INVALID_REPORT/);
      assert.equal((await db.query('select free_scans_remaining from public.profiles')).rows[0].free_scans_remaining,2);
    });
    await as(db,'service_role',null,()=>db.query("select public.set_billing_subscription($1,'manual','customer-A','subscription-A','agency_pro','active',now()+interval '1 month')",[userA]));
    await as(db,'authenticated',userA,async()=>{
      const paid=(await db.query(save,args)).rows[0].result;
      assert.equal(paid.paid,true); assert.equal(paid.remaining,0);
      const profile=(await db.query('select public.get_my_entitlements() as e')).rows[0].e;
      assert.equal(profile.plan,'agency_pro'); assert.ok(profile.subscription_expires_at);
    });
    await db.query("update public.profiles set current_period_end=now()-interval '1 day' where id=$1",[userA]);
    await as(db,'authenticated',userA,()=>reject(db.query(save,args),/NO_FREE_SCANS/));
    await db.query("update public.profiles set current_period_end=null, subscription_expires_at=null where id=$1",[userA]);
    await as(db,'authenticated',userA,()=>reject(db.query(save,args),/NO_FREE_SCANS/));
    await as(db,'service_role',null,()=>db.query("select public.set_billing_subscription($1,'manual','customer-A','subscription-A','agency_pro','canceled',now()+interval '1 month')",[userA]));
    await as(db,'authenticated',userA,()=>reject(db.query(save,args),/NO_FREE_SCANS/));
    const event={id:'synthetic-event-0001',type:'purchase',userId:userB,plan:'agency_pro',occurredAt:new Date(Date.now()-10000).toISOString(),periodEnd:new Date(Date.now()+86400000).toISOString(),settlementReference:'synthetic-verified-reference'};
    await as(db,'authenticated',userB,()=>reject(db.query('select public.apply_manual_billing_event($1::jsonb)',[event]),/permission denied/));
    await as(db,'service_role',null,async()=>{
      assert.equal((await db.query('select public.apply_manual_billing_event($1::jsonb) as result',[event])).rows[0].result,'applied');
      assert.equal((await db.query('select public.apply_manual_billing_event($1::jsonb) as result',[event])).rows[0].result,'duplicate');
      await reject(db.query('select public.apply_manual_billing_event($1::jsonb)',[{...event,plan:'team_ci'}]),/EVENT_ID_CONFLICT/);
      await reject(db.query('select public.apply_manual_billing_event($1::jsonb)',[{...event,id:'synthetic-event-stale',occurredAt:new Date(Date.now()-20000).toISOString()}]),/STALE_BILLING_EVENT/);
      await db.query('select public.apply_manual_billing_event($1::jsonb)',[{...event,id:'synthetic-event-cancel',type:'cancellation',occurredAt:new Date(Date.now()-5000).toISOString()}]);
    });
    assert.equal((await db.query('select subscription_status from public.profiles where id=$1',[userB])).rows[0].subscription_status,'canceled');
    console.log(`PASS PostgreSQL ${name}: idempotent migration, consent, private leads, RLS, billing ACL, trial credits, paid expiry and cancellation`);
  } finally { await db.close(); }
}
(async()=>{
  await testScenario('fresh',read(path.join(root,'supabase/schema.sql')));
  await testScenario('v0141',read(path.join(root,'supabase/tests/fixtures/v0141.sql')));
  await testScenario('kit',read(path.join(root,'supabase/tests/fixtures/release-kit.sql')));
  await testScenario('v0131',read(path.join(root,'supabase/tests/fixtures/v0131.sql')));
})().catch(error=>{ console.error(error.message); process.exitCode=1; });
