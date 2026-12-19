// Scale: 30 members, 5 years of monthly savings, loans, repayments, transfers, counts and year-end share-outs.
// Checks the books stay balanced and that the heavy calculations stay fast and the data fits in browser storage.
const E=require('./load.cjs')(process.argv[2]);
const fails=[]; const ok=(c,m)=>{ if(!c) fails.push(m); };
let seed=11; const R=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const td=E.today(), start=E.addMonths(td,-60);
const apply=(S,fn)=>{ const before=E.compute(S); const d=E.clone(S); fn(d); const err=E.checkInvariants(d,E.compute(d),before); if(err) throw new Error(err); return d; };
let S=E.newState(); S.cycle.start=start; S.cycle.name='Cycle 1';
S=apply(S,d=>{ for(let i=0;i<30;i++) E.opAddMember(d,{name:'Member '+(i+1),monthly:(300+Math.floor(R()*8)*100)*100,joinDate:start}); E.opAddAccount(d,{name:'GCash',kind:'ewallet'}); E.opAddAccount(d,{name:'Bank',kind:'bank'}); });
const ids=S.members.map(m=>m.id), acc=S.accounts.map(a=>a.id);
let ops=0, blocked=0;
const t0=Date.now();
for(let mo=0;mo<60;mo++){
  const day=E.addMonths(start,mo), date=day>td?td:day, mk=E.monthKey(date);
  // collection day: most members pay, into a random account
  S=apply(S,d=>{ d.settings.defaultAcct=acc[Math.floor(R()*acc.length)]; d.members.forEach(m=>{ if(R()<0.9) E.opContribute(d,m.id,m.monthly,date,'',E.cycleMonths(d).includes(mk)?mk:undefined); }); }); ops+=30;
  // a few loans and repayments
  for(let k=0;k<4;k++){ try{ S=apply(S,d=>{ const c=E.compute(d); const free=d.members.filter(m=>!c.M[m.id].activeLoan&&c.M[m.id].limit>=100000); if(!free.length) return; const m=free[Math.floor(R()*free.length)]; E.opIssueLoan(d,{memberId:m.id,amount:Math.min(c.M[m.id].limit,(5+Math.floor(R()*20))*10000),term:1+Math.floor(R()*3),date,purpose:'business'}); }); ops++; }catch(e){ blocked++; } }
  for(const l of S.loans.filter(l=>l.status==='active')){ try{ S=apply(S,d=>{ const x=E.compute(d).L[l.id]; E.opRepay(d,l.id,R()<0.6?x.owed:Math.ceil(x.owed/2),date,''); }); ops++; }catch(e){ blocked++; } }
  // deposit to the bank and a weekly-style count (4 per month)
  try{ S=apply(S,d=>{ const B=E.acctBalances(d); const from=acc.find(a=>a!=='cash'&&B[a]>0)||'cash'; if(B[from]>100000) E.opTransfer(d,{from,to:acc[2],amount:Math.floor(B[from]/2),date}); }); ops++; }catch(e){ blocked++; }
  for(let w=0;w<4;w++){ S=apply(S,d=>{ const B=E.acctBalances(d); E.opRecordCheck(d,{date,by:'Treasurer',items:d.accounts.map(a=>({acct:a.id,actual:B[a.id]}))}); }); }
  // year-end share-out every 12 months (close loans first)
  if(mo%12===11){
    for(const l of S.loans.filter(l=>l.status==='active')){ S=apply(S,d=>{ E.opRepay(d,l.id,E.compute(d).L[l.id].owed,date,'year-end'); }); }
    try{ S=apply(S,d=>{ const p=E.planDist(d,'year',{date,method:'time',cashOut:false,mode:'credit'}); E.opDistribute(d,p); }); ops++; }catch(e){ fails.push('year-end failed: '+e.message); }
  }
}
const build=Date.now()-t0;
const c=E.compute(S), B=E.acctBalances(S);
ok(c.balanced,'books balanced after 5 years'); ok(Object.values(B).reduce((a,b)=>a+b,0)===c.cash+c.fbf,'accounts add up after 5 years');
const time=(fn,n=20)=>{ const a=process.hrtime.bigint(); for(let i=0;i<n;i++) fn(); return Number(process.hrtime.bigint()-a)/1e6/n; };
const ms={compute:time(()=>E.compute(S)),accounts:time(()=>E.acctBalances(S)),check:time(()=>E.checkInvariants(S,E.compute(S))),
  report:time(()=>E.reportData(S,{key:'all',label:'All',start,end:td,closed:false}),5),clone:time(()=>E.clone(S))};
const bytes=Buffer.byteLength(JSON.stringify(S));
// every action in the app does clone + 2× compute + invariants; keep that well under a frame budget on a phone (≈4× slower than this PC)
const perAction=ms.clone+2*ms.compute+ms.check;
ok(perAction<40,`one save takes ${perAction.toFixed(1)} ms here (too slow for a phone)`);
ok(bytes<2.5e6,`data is ${(bytes/1e6).toFixed(2)} MB; browser storage allows about 5 MB`);
console.log(JSON.stringify({fails,members:S.members.length,entries:S.txns.length,loans:S.loans.length,counts:S.checks.length,cycles:S.cycles.length,blocked,buildMs:build,ms:Object.fromEntries(Object.entries(ms).map(([k,v])=>[k,+v.toFixed(2)])),perActionMs:+perAction.toFixed(1),sizeMB:+(bytes/1e6).toFixed(2)},null,1));
process.exit(fails.length?1:0);
