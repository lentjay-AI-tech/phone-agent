(function(root){'use strict';
var STOP={the:1,a:1,an:1,and:1,or:1,to:1,of:1,is:1,it:1,i:1,you:1,me:1,my:1,we:1,that:1,this:1,for:1,on:1,in:1,with:1,do:1,what:1,how:1,can:1};
function tokenize(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(function(w){return w.length>2&&!STOP[w]})}
function scoreText(q,t){var a=tokenize(q);if(!a.length)return 0;var s=' '+tokenize(t).join(' ')+' ',n=0;a.forEach(function(w){if(s.indexOf(' '+w+' ')>=0)n++});return n/a.length}
function topK(records,query,k,pid){var best=[];records.forEach(function(r){if(pid&&r.personaId&&r.personaId!==pid&&r.scope!=='owner')return;var s=scoreText(query,r.text)+(r.kind==='fact'?.25:0);if(s<=0)return;best.push({r:r,s:s});best.sort(function(a,b){return b.s-a.s});if(best.length>k)best.length=k});return best.map(function(x){return x.r})}
function extractFacts(text){var t=String(text||'').trim(),f=[],m;
if(m=t.match(/^remember(?: that)?[: ]+(.+)/i))f.push(m[1]);
if(m=t.match(/\bmy name is ([A-Za-z][A-Za-z ]{0,40})/i))f.push('Owner name: '+m[1].trim());
if(m=t.match(/\bcall me ([A-Za-z][A-Za-z ]{0,30})/i))f.push('Call owner: '+m[1].trim());
if(m=t.match(/\bi (?:really )?(like|love|prefer|hate|want|need) ([^.!?]{3,90})/i))f.push('Owner '+m[1].toLowerCase()+'s '+m[2].trim());
if(m=t.match(/\bmy ([a-z][a-z ]{2,30}?) is ([^.!?]{2,90})/i))f.push('Owner '+m[1].trim()+': '+m[2].trim());
if(m=t.match(/\bnever ([^.!?]{3,90})/i))f.push('Never: '+m[1].trim());
if(m=t.match(/\balways ([^.!?]{3,90})/i))f.push('Always: '+m[1].trim());
return f.filter(function(x,i){return f.indexOf(x)===i})}
function hashSeed(s){var h=2166136261;String(s).split('').forEach(function(c){h^=c.charCodeAt(0);h=Math.imul(h,16777619)});return(h>>>0)%1e9}
function makePersona(p){p=p||{};var name=(p.name||'DAN').trim()||'DAN';return{id:p.id||('p'+Date.now().toString(36)+Math.floor(Math.random()*999)),name:name,look:(p.look||'').trim(),act:(p.act||'direct, fast, zero fluff').trim(),voice:(p.voice||'').trim(),voiceName:(p.voiceName||'').trim(),pitch:Math.min(2,Math.max(.5,+p.pitch||1)),rate:Math.min(2,Math.max(.5,+p.rate||1)),seed:+p.seed||hashSeed(name+'|'+(p.look||'')+'|'+(p.voice||'')),lockedAt:p.lockedAt||new Date().toISOString()}}
function identityLock(p){return 'IDENTITY LOCK — same exact character every time, no redesign, no drift: '+p.name+(p.look?'. Exact look: '+p.look:'')+'. Same face, hair, outfit, age, build, colors in every image/video frame. Character seed '+p.seed+'. Voice lock: '+(p.voice||'same voice every time')+' (pitch '+p.pitch+', rate '+p.rate+'). Never change identity between scenes.'}
function lockedPrompt(p,scene){return identityLock(p)+'\nScene: '+scene}
function imagePrompt(text){var t=String(text||'').trim();if(!t)return null;var m;
if(m=t.match(/^image:\s*(.+)/i))return m[1].trim();
var s=t.toLowerCase();
if(/\b(analy[sz]e|enhance|describe|read|ocr|what(?:'s| is) in|explain)\b[^.]*\b(image|picture|photo)\b/.test(s))return null;
if(/\b(show me yourself|send (?:me )?(?:a )?selfie|your selfie|your avatar|make your avatar|persona avatar|portrait of you|picture of you|photo of you|image of you)\b/.test(s))
 return 'cinematic portrait of the persona, front view, character sheet, ultra detailed, dramatic light';
if(m=t.match(/^(?:please\s+)?(?:can you\s+|could you\s+)?(?:make|generate|create|draw|paint|render|show|give|send)(?:\s+me)?\s+(?:an?\s+|the\s+)?(?:image|picture|photo|avatar|selfie|portrait|drawing|illustration)(?:\s+of)?\s*(.*)$/i))
 return (m[1]&&m[1].trim())||'cinematic portrait of the persona, front view, character sheet';
if(m=t.match(/^(?:please\s+)?(?:can you\s+|could you\s+)?(?:draw|paint|render)\s+(?:me\s+)?(.+)$/i))return m[1].trim();
if(m=t.match(/^(?:an?\s+)?(?:image|picture|photo|drawing|illustration)\s+of\s+(.+)$/i))return m[1].trim();
return null}
function memoryContext(records,query,pid,cap){var out='';cap=cap||2400;topK(records,query,8,pid).forEach(function(r){var l='- ['+r.kind+' '+(r.ts||'').slice(0,10)+'] '+r.text+'\n';if(out.length+l.length<=cap)out+=l});return out}
var api={tokenize:tokenize,scoreText:scoreText,topK:topK,extractFacts:extractFacts,hashSeed:hashSeed,makePersona:makePersona,identityLock:identityLock,lockedPrompt:lockedPrompt,imagePrompt:imagePrompt,memoryContext:memoryContext};
root.PhoneBrain=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
