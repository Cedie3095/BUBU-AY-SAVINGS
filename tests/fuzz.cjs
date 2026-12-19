const E=require('./load.cjs')(process.argv[2]);
let seed=Number(process.argv[3]||1); const R=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const pick=a=>a[Math.floor(R()*a.length)];
const problems={};
function note(k,v){ if(!problems[k]) problems[k]={n:0,ex:v}; problems[k].n++; }
// demo
try{ const d=E.buildDemo(); const c=E.compute(d); if(!c.balanced) note('demo unbalanced'); const err=E.checkInvariants(d,c); if(err) note('demo invariant',err);}catch(e){note('demo threw',e.message);}
for(let run=0;run<300;run++){
  let S=E.buildDemo(); S.settings.feeMode=pick(['none','pct','monthly']); S.settings.feePct=pick([5,10,30]); S.settings.feeMonthly=pick([10000,50000,300000]);
  const td=E.today();
  for(let step=0;step<60;step++){
    const d=E.clone(S); const c0=E.compute(d); const prev=E.compute(S);
    const mids=d.members.map(m=>m.id); const lids=d.loans.map(l=>l.id);
    const date=pick([td,d.cycle.start>E.addDays(td,-20)?td:E.addDays(td,-20)]);
    const amt=Math.round(R()*800000);
    const op=pick(['contrib','withdraw','loan','repay','fee','default','writeoff','void','fbf','mid','year','member','admfee','levy','levy']);
    try{
      let r;
      switch(op){
        case 'contrib': E.opContribute(d,pick(mids),amt,date,''); break;
        case 'withdraw': E.opWithdraw(d,pick(mids),amt,date,''); break;
        case 'loan': E.opIssueLoan(d,{memberId:pick(mids),sponsorId:R()<.5?pick(mids):'',amount:amt,term:1+Math.floor(R()*3),date,purpose:''}); break;
        case 'repay': if(lids.length) E.opRepay(d,pick(lids),R()<.5?c0.L[pick(lids)].owed:amt,date,''); break;
        case 'fee': if(lids.length) E.opLateFee(d,pick(lids),Math.round(R()*20000),date,''); break;
        case 'default': if(lids.length) r=E.opDefault(d,pick(lids),date); break;
        case 'writeoff': if(lids.length) E.opWriteoff(d,pick(lids),date); break;
        case 'void': if(d.txns.length) E.opVoid(d,pick(d.txns).id,'x'); break;
        case 'fbf': E.opFbf(d,pick(['spend','income']),Math.round(R()*10000),date,'n'); break;
        case 'mid': E.opDistribute(d,E.planDist(d,'mid',{date:td,mode:pick(['cash','credit'])})); break;
        case "year": E.opDistribute(d,E.planDist(d,'year',{date:td,cashOut:R()<.5,mode:'credit'})); break;
        case 'admfee': E.opAdminFee(d,R()<.5?E.feeOwed(d,td):Math.round(R()*100000),date,''); break;
        case 'levy': E.opFundLevy(d,{how:pick(['equal','pct']),value:R()<.5?Math.round(R()*50):Math.round(R()*300000),date,note:'vote',memberIds:mids.filter(()=>R()<.7)}); break;
        case 'member': E.opAddMember(d,{name:'M'+run+'_'+step,monthly:50000}); break;
      }
      const c=E.compute(d); const err=E.checkInvariants(d,c,prev);
      if(err){ continue; } // mutate would reject
      // extra consistency checks
      for(const l of d.loans){ const x=c.L[l.id];
        if(x.oP<0||x.oI<0||x.oF<0) note('negative outstanding part',{op,l:l.id,x:{oP:x.oP,oI:x.oI,oF:x.oF}});
        if(l.status==='paid'&&x.owed!==0) note('paid with owed',op);
        if(l.status==='active'&&x.owed<=0) note('active with 0 owed',op);
      }
      for(const m of d.members){ const x=c.M[m.id]; if(x.locked<x.lockedOwn+x.lockedSponsor&&d.loans.some(l=>l.status==='active')) note('collateral exceeds savings (unsecured)',{op,m:m.name,sav:x.savings,need:x.lockedOwn+x.lockedSponsor}); }
      if(c.outstandingP>c.totalSavings) note('lent > savings',op);
      if(c.pool<0||c.fbf<0||c.cash<0) note('negative pool/fund/cash',op);
      for(const t of d.txns) if(t.type==='fund_levy'&&t.shares.reduce((a,x)=>a+x.amount,0)!==t.amount) note('levy shares mismatch',op);
      S=d;
    }catch(e){ if(!/^(No management fee|The fee is|Write when|Choose at least|The percentage|.*free savings|This entry is part|Enter|Date|Not enough|Only|.*can withdraw|.*limit|.*cap|.*active|This loan|Nothing|Amount exceeds|Late fees|Only|Already|This type|Entries|Loan was|Add a|Mid-year|Needs|No interest|.*loan\(s\)|Voiding|Repayment|Loss|A member|Borrower|Has made|No other|Term|Sponsor|Exceeds|Group|Within)/.test(e.message)) note('unexpected throw '+op,e.message+' '+(e.stack||'').split('\n')[1]); }
  }
}
console.log(JSON.stringify(problems,null,1));
process.exit(Object.keys(problems).length?1:0);
