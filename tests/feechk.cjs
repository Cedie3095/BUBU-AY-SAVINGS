const E=require('./load.cjs')(process.argv[2]);
const out={};
// 1) pct fee at mid-year: order fee -> fund -> dividends
let d=E.buildDemo(); d.settings.feeMode='pct'; d.settings.feePct=10; d.settings.fbfOnMidYear=true;
let c=E.compute(d); const pool=c.pool; const plan=E.planDist(d,'mid',{date:E.today(),mode:'credit'});
out.pct={pool,fee:plan.feeCut,fbf:plan.fbfCut,dist:plan.dist,blockers:plan.blockers};
// 2) monthly fee: owed, pay, cap at pool
d=E.buildDemo(); d.settings.feeMode='monthly'; d.settings.feeMonthly=30000; c=E.compute(d);
out.monthly={owed:E.feeOwed(d,E.today()),pool:c.pool};
try{ E.opAdminFee(d,c.pool+100,E.today(),''); out.monthly.over='ACCEPTED (bad)'; }catch(e){ out.monthly.over=e.message; }
E.opAdminFee(d,10000,E.today(),'jan'); c=E.compute(d); out.monthly.afterPay={owed:E.feeOwed(d,E.today()),pool:c.pool,bal:c.balanced};
// 3) levy equal and pct, locked savings blocked
d=E.buildDemo(); c=E.compute(d); const ids=d.members.filter(m=>m.active).map(m=>m.id);
const before={tot:c.totalSavings,fbf:c.fbf,cash:c.cash};
const pl=E.planLevy(d,{how:'equal',value:20000,memberIds:ids}); out.levyShort=pl.short.map(r=>r.name);
const okIds=pl.rows.filter(r=>r.ok).map(r=>r.memberId);
E.opFundLevy(d,{how:'equal',value:20000,date:E.today(),note:'Voted',memberIds:okIds}); c=E.compute(d);
out.levy={n:okIds.length,savDrop:before.tot-c.totalSavings,fbfUp:c.fbf-before.fbf,cashDrop:before.cash-c.cash,bal:c.balanced};
try{ E.opFundLevy(d,{how:'pct',value:100,date:E.today(),note:'x',memberIds:ids}); out.lockedBlocked='ACCEPTED (bad)'; }catch(e){ out.lockedBlocked=e.message; }
try{ E.opFundLevy(d,{how:'pct',value:5,date:E.today(),note:'',memberIds:okIds}); }catch(e){ out.noNote=e.message; }
// void levy restores
const lt=d.txns.find(t=>t.type==='fund_levy'); E.opVoid(d,lt.id,'mistake'); c=E.compute(d); out.voidRestores=c.totalSavings===before.tot&&c.fbf===before.fbf;
console.log(JSON.stringify(out,null,1));
// assertions: fee comes out of interest before the fund and dividends, never from savings
const fail=[];
if(out.pct.fee!==Math.round(out.pct.pool*0.10)) fail.push('pct fee');
if(out.pct.fee+out.pct.fbf+out.pct.dist>out.pct.pool) fail.push('pct split exceeds pool');
if(!/never from savings/.test(out.monthly.over||'')) fail.push('monthly fee over interest not blocked');
if(!out.monthly.afterPay.bal||!out.levy.bal) fail.push('unbalanced');
if(out.levy.savDrop!==out.levy.fbfUp||out.levy.fbfUp!==out.levy.cashDrop) fail.push('levy mismatch');
if(out.lockedBlocked==='ACCEPTED (bad)'||!out.noNote||!out.voidRestores) fail.push('levy guards');
console.log(JSON.stringify({fails:fail}));
process.exit(fail.length?1:0);
