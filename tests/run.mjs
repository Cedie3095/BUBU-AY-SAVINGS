// Runs every test suite against ../index.html.
//   node tests/run.mjs            all suites
//   node tests/run.mjs fuzz e2e   only the named ones
// Browser suites need the browser-automation runner (patchright). Point PONDO_BROWSER at its browser.mjs
// if it is not in the default place. Screenshots and generated files go to tests/out (not committed).
import {spawnSync} from 'child_process';
import {mkdirSync} from 'fs';
import {fileURLToPath, pathToFileURL} from 'url';
import path from 'path';
const here=path.dirname(fileURLToPath(import.meta.url));
const app=path.resolve(here,'..','index.html');
const out=path.join(here,'out'); mkdirSync(out,{recursive:true});
const browser=process.env.PONDO_BROWSER||path.join(process.env.USERPROFILE||process.env.HOME||'','.claude','skills','browser-automation','browser.mjs');
import {existsSync} from 'fs';
const NODE=[['fuzz',['fuzz.cjs',app,'9']],['fees-engine',['feechk.cjs',app]],['evidence-engine',['evidence.cjs',app]],['scale',['scale.cjs',app]]];
const WEB=['e2e','storage','rep','repm','sp','fees','bulk','evidence','brand'];
const want=process.argv.slice(2);
const on=n=>!want.length||want.includes(n);
let failed=0;
const show=(name,ok,txt)=>{ console.log(`${ok?'PASS':'FAIL'}  ${name}`); if(!ok){ failed++; console.log(txt.split('\n').slice(-25).join('\n')); } };
for(const [name,args] of NODE){ if(!on(name)||!existsSync(path.join(here,args[0]))) continue;
  const r=spawnSync(process.execPath,args.map((a,i)=>i?a:path.join(here,a)),{cwd:out,encoding:'utf8'});
  const txt=(r.stdout||'')+(r.stderr||'');
  show(name,r.status===0,txt); }
for(const name of WEB){ if(!on(name)||!existsSync(path.join(here,name+'.mjs'))) continue;
  const r=spawnSync(process.execPath,[browser,pathToFileURL(app).href,'--script',path.join(here,name+'.mjs')],{cwd:out,encoding:'utf8',timeout:300000});
  const txt=(r.stdout||'')+(r.stderr||'');
  const bad=/SCRIPT ERROR/.test(txt)||/"(errs|fails|leaked|others|problems)": \[\s*"/.test(txt)||/console errors\/warnings \((?!0\))/.test(txt);
  show(name,r.status===0&&!bad,txt); }
console.log(failed?`\n${failed} suite(s) failed`:'\nAll suites passed');
process.exit(failed?1:0);
