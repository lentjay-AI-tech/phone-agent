const B=require('../app/brain.js');let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);n++};
const p1=B.makePersona({name:'Nova',look:'red jacket, dark hair',voice:'warm female',pitch:1.1,rate:.95});
const p2=B.makePersona({name:'DAN',look:'blue android',voice:'deep male'});
ok(p1.seed!==p2.seed,'seeds differ');ok(B.makePersona(p1).seed===p1.seed,'seed locked/stable');
ok(B.lockedPrompt(p1,'beach').includes('red jacket')&&B.lockedPrompt(p1,'beach').includes(String(p1.seed)),'identity lock in prompt');
ok(B.identityLock(p1).includes('warm female'),'voice lock');
const f=B.extractFacts('remember my dog is Rex and I prefer short answers');
ok(f.length>=2,'facts '+f);
const mem=[{kind:'fact',text:'Owner dog: Rex',scope:'owner',ts:'2026-12-26'},
 {kind:'chat',text:'talked about truck tires',personaId:p1.id,ts:'2026-12-25'},
 {kind:'chat',text:'secret other persona dog note',personaId:p2.id,ts:'2026-12-25'}];
const ctx=B.memoryContext(mem,'what is my dog name',p1.id);
ok(ctx.includes('Rex'),'recall');ok(!ctx.includes('secret'),'persona isolation');
ok(B.topK(mem,'dog',1,p1.id).length===1,'topK slice cap');
ok(B.memoryContext(mem,'dog',p1.id,40).length<=40,'char cap');
console.log('PASS '+n+'/'+n);
