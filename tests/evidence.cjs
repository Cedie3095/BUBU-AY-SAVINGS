// Money location engine: accounts must always hold exactly cash on hand + Future Fund.
const E=require('./load.cjs')(process.argv[2]);
const fails=[]; const ok=(c,m)=>{ if(!c) fails.push(m); };
const td=E.today(), sum=B=>Object.values(B).reduce((a,b)=>a+b,0);
const holds=(d,tag)=>{ const c=E.compute(d), B=E.acctBalances(d); ok(sum(B)===c.cash+c.fbf,`${tag}: accounts ${sum(B)} != cash+fund ${c.cash+c.fbf}`); ok(!E.checkAccounts(d,c),`${tag}: ${E.checkAccounts(d,c)}`); return B; };
// apply like the app does: on a copy, only keep it if the invariants pass
const apply=(S,fn)=>{ const d=E.clone(S), before=E.compute(S); fn(d); const c=E.compute(d); const err=E.checkInvariants(d,c,before); if(err) throw new Error(err); return d; };

let S=E.buildDemo({money:false}); holds(S,'demo');
ok(S.txns.every(t=>!t.acct||t.acct==='cash'),'demo entries default to cash box');
const B0=E.acctBalances(S); ok(B0.cash===E.compute(S).cash+E.compute(S).fbf,'old entries count as Cash box');
// accounts
S=apply(S,d=>E.opAddAccount(d,{name:'GCash',kind:'ewallet',provider:'GCash',ref:'0917 123 4567',holder:'Treasurer'}));
S=apply(S,d=>E.opAddAccount(d,{name:'BDO savings',kind:'bank',provider:'BDO',ref:'001234567890'}));
const g=S.accounts.find(a=>a.name==='GCash'), b=S.accounts.find(a=>a.name==='BDO savings');
ok(g.ref==='4567'&&b.ref==='7890','only last 4 digits of account numbers are kept');
try{ apply(S,d=>E.opAddAccount(d,{name:'gcash',kind:'ewallet'})); fails.push('duplicate account name accepted'); }catch(e){}
// transfer
const cash0=E.acctBalances(S).cash;
S=apply(S,d=>E.opTransfer(d,{from:'cash',to:b.id,amount:500000,date:td,note:'Deposit'}));
let B=holds(S,'after transfer'); ok(B.cash===cash0-500000&&B[b.id]===500000,'transfer moves money between accounts');
ok(E.compute(S).totalSavings===E.compute(E.buildDemo({money:false})).totalSavings,'transfer does not change savings');
try{ apply(S,d=>E.opTransfer(d,{from:g.id,to:'cash',amount:100,date:td})); fails.push('overdrawn transfer accepted'); }catch(e){ ok(/below ₱0/.test(e.message),'overdraw message: '+e.message); }
try{ apply(S,d=>E.opTransfer(d,{from:'cash',to:'cash',amount:100,date:td})); fails.push('same-account transfer accepted'); }catch(e){}
// contribution straight into GCash
const m=S.members.find(x=>x.active);
S=apply(S,d=>{ const t=E.opContribute(d,m.id,100000,td,'gcash',E.monthKey(td)); });
let t=S.txns[S.txns.length-1]; ok(t.acct==='cash','default account is the cash box');
S=apply(S,d=>{ d.settings.defaultAcct=g.id; E.opContribute(d,m.id,50000,td,'gcash',E.monthKey(td)); });
t=S.txns[S.txns.length-1]; ok(t.acct===g.id,'default account setting is used'); ok(t.rno>0,'contribution gets a receipt number');
B=holds(S,'gcash contribution'); ok(B[g.id]===50000,'GCash holds the contribution');
// expense from interest, bank interest into pool
const pool0=E.compute(S).pool;
S=apply(S,d=>E.opBankInterest(d,{acct:b.id,amount:1234,date:td,note:'Quarterly interest'}));
ok(E.compute(S).pool===pool0+1234,'bank interest joins the interest pool'); holds(S,'bank interest');
S=apply(S,d=>E.opExpense(d,{acct:g.id,amount:1500,date:td,note:'Cash-in fee'}));
ok(E.compute(S).pool===pool0+1234-1500,'charge comes out of interest'); holds(S,'expense');
try{ apply(S,d=>E.opExpense(d,{acct:'cash',amount:E.compute(S).pool+1,date:td,note:'too big'})); fails.push('charge above interest accepted'); }catch(e){ ok(/never from savings/.test(e.message),'charge guard message'); }
try{ apply(S,d=>E.opExpense(d,{acct:'cash',amount:100,date:td,note:''})); fails.push('charge without note accepted'); }catch(e){}
// void a transfer restores; voiding a contribution that was moved on is blocked
const tr=S.txns.find(x=>x.type==='transfer');
let S2=apply(S,d=>E.opVoid(d,tr.id,'typo')); B=holds(S2,'void transfer'); ok(B[b.id]===1234&&B.cash===E.acctBalances(S).cash+500000,'void transfer restores balances');
const gc=S.txns.filter(x=>x.type==='contribution'&&x.acct===g.id).pop();
S2=apply(S,d=>E.opTransfer(d,{from:g.id,to:'cash',amount:E.acctBalances(d)[g.id],date:td}));
try{ apply(S2,d=>E.opVoid(d,gc.id,'wrong')); fails.push('void leaving GCash negative accepted'); }catch(e){ ok(/below ₱0/.test(e.message),'void guard: '+e.message); }
// closing accounts
try{ apply(S,d=>E.opEditAccount(d,g.id,{active:false})); fails.push('closed account with money'); }catch(e){}
try{ apply(S,d=>E.opEditAccount(d,'cash',{active:false})); fails.push('closed cash box'); }catch(e){}
// count
const Bn=E.acctBalances(S);
let S3=apply(S,d=>E.opRecordCheck(d,{date:td,by:'Treasurer',items:S.accounts.map(a=>({acct:a.id,actual:Bn[a.id]}))}));
ok(S3.checks[0].matched===true,'matching count is marked matched');
try{ apply(S,d=>E.opRecordCheck(d,{date:td,by:'T',items:S.accounts.map(a=>({acct:a.id,actual:Bn[a.id]+(a.id==='cash'?-1500:0)}))})); fails.push('mismatch without note accepted'); }catch(e){}
S3=apply(S3,d=>E.opRecordCheck(d,{date:td,by:'T',note:'₱15 bank fee',items:S.accounts.map(a=>({acct:a.id,actual:Bn[a.id]+(a.id===b.id?-1500:0)}))}));
ok(!S3.checks[1].matched&&S3.checks[1].diff===-1500,'mismatch recorded with difference');
// schedule: weekly on Monday -> next Monday strictly after the last count
S3.settings.checkEvery='week'; S3.settings.checkDay=1; const nx=E.nextCheckDue(S3);
ok(new Date(nx+'T00:00:00Z').getUTCDay()===1&&nx>td&&E.addDays(td,7)>=nx,'next weekly count is the next Monday: '+nx);
S3.settings.checkEvery='2weeks'; const nx2=E.nextCheckDue(S3); ok(nx2>=E.addDays(td,8)&&nx2<=E.addDays(td,14),'2-weekly count: '+nx2);
// words & normalize of old data
ok(E.pesoWords(123450)==='One thousand two hundred thirty-four pesos and 50/100 only',E.pesoWords(123450));
ok(E.pesoWords(100)==='One peso only',E.pesoWords(100));
const old=JSON.parse(JSON.stringify(E.buildDemo({money:false}))); delete old.accounts; delete old.checks; delete old.signoffs; old.seq={m:9,l:9,t:99,d:2};
const n=E.normalizeState(old); ok(n.accounts.length===1&&n.seq.r===1&&n.checks.length===0,'old backups get a Cash box');
holds(n,'normalized old data');
// random walk
let seed=7; const R=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}; const pick=a=>a[Math.floor(R()*a.length)];
let W=E.buildDemo({money:false}); W=apply(W,d=>{E.opAddAccount(d,{name:'GCash',kind:'ewallet'});E.opAddAccount(d,{name:'Bank',kind:'bank'});});
let applied=0;
for(let i=0;i<4000;i++){
  const ids=W.accounts.map(a=>a.id), amt=Math.floor(R()*300000)+100, mem=pick(W.members.filter(x=>x.active));
  try{ W=apply(W,d=>{ const op=pick(['tr','tr','co','wd','ex','bi','void','def']);
    if(op==='tr') E.opTransfer(d,{from:pick(ids),to:pick(ids),amount:amt,date:td});
    if(op==='co'){ d.settings.defaultAcct=pick(ids); E.opContribute(d,mem.id,amt,td,'',E.monthKey(td)); }
    if(op==='wd'){ d.settings.defaultAcct=pick(ids); E.opWithdraw(d,mem.id,Math.floor(amt/3),td,''); }
    if(op==='ex') E.opExpense(d,{acct:pick(ids),amount:Math.floor(amt/50)+1,date:td,note:'fee'});
    if(op==='bi') E.opBankInterest(d,{acct:pick(ids),amount:Math.floor(amt/40)+1,date:td});
    if(op==='void'){ const v=d.txns.filter(x=>!x.voided&&['transfer','expense','bank_interest','contribution'].includes(x.type)); if(v.length) E.opVoid(d,pick(v).id,'x'); }
    if(op==='def') E.opFbf(d,'spend',Math.floor(amt/20)+1,td,'supplies'); });
    applied++;
  }catch(e){ if(!/below ₱0|different|greater than zero|interest is available|Not enough|can withdraw|free savings|collateral|Future Fund|pool cannot|exceeds|locked/i.test(e.message)) fails.push('unexpected: '+e.message); }
  const c=E.compute(W), BB=E.acctBalances(W);
  if(sum(BB)!==c.cash+c.fbf||Object.values(BB).some(v=>v<0)||!c.balanced){ fails.push('random walk broke at step '+i); break; }
}
ok(applied>800,'random walk applied enough ops: '+applied);
console.log(JSON.stringify({fails,applied},null,1));
process.exit(fails.length?1:0);
