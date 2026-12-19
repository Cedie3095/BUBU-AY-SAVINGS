const fs=require('fs');
module.exports=function(file){
  const html=fs.readFileSync(file,'utf8');
  const js=html.split('<script>').map(x=>x.split('</script>')[0]).sort((a,b)=>b.length-a.length)[0];
  const a=js.indexOf("const STORE_KEY"), b=js.indexOf("/* ---------------- UI infrastructure");
  const c=js.indexOf("/* ---------------- legacy import"), e=js.indexOf("/* ---------------- PIN");
  const code=js.slice(a,b)+js.slice(c,e)+"\nreturn {DEF_SETTINGS,newState,compute,checkInvariants,syncLoanStatus,opAddMember,opContribute,opWithdraw,loanCheck,opIssueLoan,opRepay,opLateFee,opDefault,opWriteoff,opVoid,opFbf,planDist,opDistribute,buildDemo,migrateLegacy,addMonths,addDays,today,shareDays,clone,fmt,opAdminFee,opFundLevy,planLevy,feeOwed,acctBalances,opAddAccount,opEditAccount,opTransfer,opExpense,opBankInterest,opRecordCheck,nextCheckDue,opSignoff,reviewMonths,ledgerSeal,pesoWords,checkAccounts,moneyMoves,normalizeState,addTxn,monthEnd,monthKey,reportData,cycleMonths};";
  const localStorage={getItem(){return null},setItem(){}};
  const toast=()=>{};
  return new Function('localStorage','toast','document',code)(localStorage,toast,{});
};
