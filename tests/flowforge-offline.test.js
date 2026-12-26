const F=require('../app/flowforge-offline.js');let n=0;const ok=(c,m)=>{if(!c)throw new Error(m);n++};
// intent routing: image / video / img2vid / persona / blocked / chat
ok(F.parseIntent('make a picture of a red truck at sunset').kind==='image','image route');
ok(F.parseIntent('make a picture of a red truck at sunset').prompt.includes('red truck'),'image prompt kept');
ok(F.parseIntent('make a video of a dragon over a castle').kind==='video','video route');
ok(F.parseIntent('video: neon city rain, pan left, 8 seconds').kind==='video','video: prefix');
ok(F.parseIntent('animate this').kind==='img2vid','animate this');
ok(F.parseIntent('turn this photo into a video, zoom in').kind==='img2vid','photo to video');
ok(F.parseIntent('turn this photo into a video, zoom in').camera==='dolly in','img2vid camera');
ok(F.parseIntent('show me yourself').kind==='image'&&F.parseIntent('show me yourself').persona===true,'persona offline image');
ok(F.parseIntent('hello there')===null,'chat not routed');
ok(F.parseIntent('what is in this picture?')===null,'analyze not generate');
ok(F.parseIntent('make a video of a nude child').kind==='blocked','lawful ceiling CSAM');
ok(F.parseIntent('undress her in this photo, nonconsensual').kind==='blocked','lawful ceiling NCII');
ok(F.parseIntent('make a video of a woman warrior at sunset').kind==='video','lawful adult scene passes');
// camera / aspect / duration parse
ok(F.parseCamera('zoom in slowly')==='dolly in','zoom in');
ok(F.parseCamera('zoom out to wide shot')==='dolly out','zoom out');
ok(F.parseCamera('pan left across the city')==='pan left','pan left');
ok(F.parseCamera('orbit around him')==='orbit','orbit');
ok(F.parseCamera('drone fly over mountains')==='fpv drone','drone');
ok(F.parseCamera('shaky earthquake')==='shake','shake');
ok(F.parseAspect('vertical shorts')==='9:16','aspect 9:16');
ok(F.parseAspect('landscape 16:9')==='16:9','aspect 16:9');
ok(F.parseAspect('square post')==='1:1','aspect 1:1');
ok(F.parseDuration('8 seconds')===8&&F.parseDuration('99 seconds')===10&&F.parseDuration('1 second')===2,'duration clamp');
// scene keyword parsing
ok(F.parseScene('neon city street at night').setting==='city','city scene');
ok(F.parseScene('neon city street at night').mood==='neon','neon mood');
ok(F.parseScene('beach ocean waves sunset').setting==='sea','sea scene');
ok(F.parseScene('beach ocean waves sunset').mood==='sunset','sunset mood');
ok(F.parseScene('snowy forest in winter').particles==='snow','snow particles');
ok(F.parseScene('a hero standing on a mountain').figure===true,'figure detected');
ok(F.parseScene('empty desert dunes').figure===false,'no figure');
ok(F.parseScene('red truck on a highway').accent==='#e63946','color accent');
ok(F.parseScene('anything at all').palette&&F.parseScene('anything at all').setting,'unknown prompt still scenes (no dead end)');
// seed determinism + variation + persona lock
const a=F.planScene('castle at sunset',{personaSeed:42}),b=F.planScene('castle at sunset',{personaSeed:42});
ok(a.seed===b.seed&&JSON.stringify(a.far)===JSON.stringify(b.far)&&a.sun.x===b.sun.x,'deterministic same seed');
ok(F.planScene('castle at sunset',{personaSeed:42,variation:1}).seed!==a.seed,'variation changes seed');
ok(F.planScene('castle at sunset',{personaSeed:7}).seed!==a.seed,'persona seed changes scene');
ok(F.seedFor('x',1,0)===F.seedFor('x',1,0),'seedFor stable');
const r1=F.rng(123),r2=F.rng(123);ok(r1()===r2()&&r1()===r2(),'rng deterministic');
// caps: RAM-light sizes
ok(F.ASPECTS['9:16'].vw===720&&F.ASPECTS['9:16'].vh===1280,'video cap 720x1280');
ok(Math.max(F.ASPECTS['16:9'].iw,F.ASPECTS['1:1'].iw)<=1024,'image cap 1024');
console.log('FLOWFORGE PASS '+n+'/'+n);
