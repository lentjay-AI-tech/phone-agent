// Forge v2.1: 33 tabs (Home + 32 tools), definitions, mirrors identical, every tool runs.
const fs=require('fs'),assert=require('assert');
const app=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const apk=fs.readFileSync(__dirname+'/../android/app/src/main/assets/index.html','utf8');
assert.strictEqual(app,apk,'app/APK mirror differs');
assert(!/(sk-[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|BEGIN [A-Z ]*PRIVATE KEY)/.test(app),'secret-like string in APK assets');
const script=app.match(/<script>([\s\S]*)<\/script>/)[1];
const TOOLS=new Function(script.split('let cur=')[0]+';return TOOLS')();
assert.strictEqual(TOOLS.length,33,'tabs='+TOOLS.length);
assert.strictEqual(new Set(TOOLS.map(t=>t.id)).size,33,'duplicate tab ids');
for(const t of TOOLS){assert(t.name&&t.plain&&t.does&&t.does.length>20,t.id+' definition');
 for(const f of t.fields)assert(f.label&&f.help,t.id+' field help '+f.k);
 for(const e of t.extra||[])assert(e[1]&&e[1].length>10,t.id+' extra definition')}
assert(app.includes('data-def')&&app.includes('title="${esc(t.does)}"'),'hover+long-press definitions missing');
assert(app.includes('All 33 tabs')&&!app.includes('All 17'),'stale tab count');
assert(app.includes('phone.html')&&fs.existsSync(__dirname+'/../app/phone.html'),'phone agent link missing');
global.localStorage={_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=v},removeItem(k){delete this._[k]}};
global.speechSynthesis={cancel(){},speak(){}};global.SpeechSynthesisUtterance=function(t){this.text=t};
global.document={getElementById:()=>({style:{},getContext:()=>new Proxy({},{get:(o,p)=>p==='measureText'?()=>({width:10}):p==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}}),toBlob(){}}),createElement:()=>({click(){}})};
global.URL.createObjectURL=()=>'x';global.URL.revokeObjectURL=()=>{};
const v=JSON.parse(fs.readFileSync(__dirname+'/../version.json','utf8'));
assert.strictEqual(v.versionCode,7);assert.strictEqual(v.versionName,'2.1');
(async()=>{let pass=0;for(const t of TOOLS){if(t.id==='home')continue;const vals={};
 t.fields.forEach(f=>vals[f.k]=f.type==='select'?f.def.split('|')[0]:f.def);
 const out=await t.run(vals,t);assert(typeof out==='string'&&out.length>10,t.id+' empty output');pass++}
 console.log(`forge.test PASS 33/33 tabs, ${pass}/32 tools run, mirror OK, v2.1`)})().catch(e=>{console.error(e);process.exit(1)});
