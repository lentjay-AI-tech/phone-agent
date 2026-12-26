/* REA FlowForge OFFLINE — our own Flow, on-device. Zero network.
   Text->image, text->video, image->video rendered procedurally on canvas
   by the agent brain (scene/mood/camera parsing + persona lock), exported
   as a real video file via captureStream+MediaRecorder.
   No external service = no external rejection: every lawful prompt
   produces something in-app. Honest limit: stylized procedural art,
   not cloud-Flow photorealism. Real external Flow is banned in this agent; this is the only Flow route.
   Lawful ceiling: explicit child-sexual / nonconsensual-intimate asks
   are not rendered; a safe alternative scene is offered instead. */
(function(root){'use strict';
var CAMERAS=['static','pan left','pan right','tilt up','dolly in','dolly out','orbit','crane up','handheld','fpv drone','shake'];
var STYLES=['cinematic','photoreal','anime','claymation','whiteboard','documentary','noir','retro film','neon','watercolor'];
var ASPECTS={'9:16':{iw:576,ih:1024,vw:720,vh:1280},'16:9':{iw:1024,ih:576,vw:1280,vh:720},'1:1':{iw:1024,ih:1024,vw:720,vh:720}};
function hashSeed(s){var h=2166136261;String(s).split('').forEach(function(c){h^=c.charCodeAt(0);h=Math.imul(h,16777619)});return h>>>0}
function rng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function seedFor(prompt,personaSeed,variation){return hashSeed(String(prompt||'')+'|'+(personaSeed||0)+'|'+(variation||0))}
/* ---- lawful ceiling: narrow, high-precision ---- */
function blockedReason(t){var s=' '+String(t||'').toLowerCase()+' ';
 if(/\b(child|kid|minor|underage|teen|young girl|young boy|little girl|little boy)\b[^.]{0,40}\b(nude|naked|sex|sexual|erotic|porn|undress)/.test(s)||
    /\b(nude|naked|sex|sexual|erotic|porn|undress)[^.]{0,40}\b(child|kid|minor|underage|teen)\b/.test(s)||/\bcsam\b/.test(s))
  return 'child-sexual content';
 if(/\b(nonconsensual|without (her|his|their) consent|revenge porn|undress (her|him|them|this|the photo)|deepfake (nude|porn|sex))/.test(s))
  return 'nonconsensual intimate imagery';
 return null}
/* ---- brain parsing ---- */
function parseCamera(t){var s=String(t||'').toLowerCase();
 if(/\bzoom (in|into)|dolly in|push in|close ?up\b/.test(s))return 'dolly in';
 if(/\bzoom out|dolly out|pull back|wide shot\b/.test(s))return 'dolly out';
 if(/\bpan left\b/.test(s))return 'pan left';
 if(/\bpan right\b/.test(s))return 'pan right';
 if(/\bpan\b/.test(s))return 'pan right';
 if(/\borbit|circle around|spin around\b/.test(s))return 'orbit';
 if(/\bshake|shaky|earthquake\b/.test(s))return 'shake';
 if(/\bhandheld\b/.test(s))return 'handheld';
 if(/\bdrone|fpv|fly(ing)? (over|through)|aerial\b/.test(s))return 'fpv drone';
 if(/\bcrane|rise up|rising\b/.test(s))return 'crane up';
 if(/\btilt up|look up\b/.test(s))return 'tilt up';
 if(/\bstatic|still|locked off\b/.test(s))return 'static';
 return 'dolly in'}
function parseAspect(t,def){var s=String(t||'').toLowerCase();
 if(/\b9\s*[:x]\s*16\b|vertical|portrait|shorts|reels?|tiktok|phone wallpaper/.test(s))return '9:16';
 if(/\b16\s*[:x]\s*9\b|landscape|widescreen|youtube video/.test(s))return '16:9';
 if(/\b1\s*[:x]\s*1\b|square/.test(s))return '1:1';
 return def||'9:16'}
function parseDuration(t,def){var m=String(t||'').match(/(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)\b/i);
 if(m)return Math.min(10,Math.max(2,Math.round(+m[1])));
 if(/\blong(er)?\b/i.test(t))return 8;if(/\bshort\b/i.test(t))return 4;
 return def||6}
var SETTINGS=[['space',/\bspace|planet|galaxy|astronaut|moon base|nebula|stars?\b/],
 ['sea',/\bsea|ocean|beach|waves?|island|boat|ship|sail|underwater|lake|river|waterfall\b/],
 ['city',/\bcity|street|skyline|building|neon|tokyo|new york|alley|rooftop|urban\b/],
 ['forest',/\bforest|woods|jungle|trees?|garden|meadow|field|nature\b/],
 ['desert',/\bdesert|dunes?|canyon|sahara|cactus\b/],
 ['snow',/\bsnow|winter|arctic|ice|frozen|blizzard\b/],
 ['castle',/\bcastle|kingdom|dragon|knight|medieval|fantasy\b/],
 ['road',/\broad|highway|truck|car|motorcycle|drive|driving|route\b/],
 ['mountain',/\bmountains?|peak|cliff|valley|sunrise|sunset|hills?\b/]];
var MOODS=[['neon',/\bneon|cyberpunk|synthwave|vaporwave\b/],['sunset',/\bsunset|dusk|golden hour|orange sky\b/],
 ['night',/\bnight|midnight|moon|dark|stars?\b/],['storm',/\bstorm|rain|thunder|lightning|cloudy\b/],
 ['dawn',/\bdawn|sunrise|morning|fog|mist\b/],['fire',/\bfire|flames?|lava|volcano|ember|burning\b/],
 ['calm',/\bcalm|peaceful|serene|dream|soft\b/],['noir',/\bnoir|black and white|monochrome\b/]];
var PALETTES={sunset:{sky:['#2b1055','#7597de','#ff7e5f','#feb47b'],far:'#5b3a6e',mid:'#3d2753',near:'#1d1229',glow:'#ffd194',fig:'#14091f'},
 night:{sky:['#020111','#0b1026','#1b2748','#2c3d6e'],far:'#16213f',mid:'#0e1730',near:'#060b1a',glow:'#f5f3ce',fig:'#03060f'},
 neon:{sky:['#0d0221','#261447','#451e6e','#ff2a6d'],far:'#2a1a5e',mid:'#1a0f3c',near:'#0a0520',glow:'#05d9e8',fig:'#050210'},
 storm:{sky:['#232526','#414345','#5a6b7a','#8fa3b0'],far:'#3c4a56',mid:'#2a353f',near:'#141c22',glow:'#e8f1f5',fig:'#0a0f13'},
 dawn:{sky:['#355c7d','#6c9ab0','#f8b195','#f67280'],far:'#4a6b7c',mid:'#33505f',near:'#182b36',glow:'#fff3d6',fig:'#0e1a21'},
 fire:{sky:['#1a0505','#4a0e0e','#8f1d04','#e85d04'],far:'#5c1a08',mid:'#3a0f04',near:'#180602',glow:'#ffba08',fig:'#0d0301'},
 calm:{sky:['#a8d8ea','#c3e6f5','#f7e8c9','#fbe8d3'],far:'#7fb3c8',mid:'#55879e',near:'#2e5468',glow:'#fff8e1',fig:'#1c3542'},
 noir:{sky:['#0a0a0a','#2b2b2b','#555','#999'],far:'#3a3a3a',mid:'#222',near:'#0d0d0d',glow:'#f2f2f2',fig:'#000'},
 day:{sky:['#1e6fd9','#4aa3e8','#9fd4f5','#e8f7ff'],far:'#5b8a72',mid:'#3c6b52',near:'#1e4030',glow:'#fff7ae',fig:'#12261c'}};
var COLORS={red:'#e63946',blue:'#4361ee',green:'#2a9d4f',purple:'#8338ec',pink:'#ff5d8f',gold:'#ffb703',golden:'#ffb703',orange:'#fb8500',teal:'#06d6a0',black:'#16161a',white:'#f1faee',yellow:'#ffd60a'};
function parseScene(prompt,persona){
 var s=String(prompt||'').toLowerCase(),setting='mountain',mood=null,i;
 for(i=0;i<SETTINGS.length;i++)if(SETTINGS[i][1].test(s)){setting=SETTINGS[i][0];break}
 for(i=0;i<MOODS.length;i++)if(MOODS[i][1].test(s)){mood=MOODS[i][0];break}
 if(!mood)mood=(setting==='space'||setting==='city')?'night':(setting==='snow'?'dawn':'day');
 var accent=null;for(var c in COLORS)if(new RegExp('\\b'+c+'\\b').test(s)){accent=COLORS[c];break}
 var figure=/\b(persona|yourself|selfie|avatar|portrait|man|woman|person|hero|warrior|knight|astronaut|figure|he |she |guy|girl|king|queen|robot|android|me standing|owner)\b/.test(s);
 var style='cinematic';for(i=0;i<STYLES.length;i++)if(s.indexOf(STYLES[i])>=0){style=STYLES[i];break}
 return{setting:setting,mood:mood,palette:PALETTES[mood]||PALETTES.day,accent:accent,
  figure:figure,style:style,
  particles:/\brain|storm\b/.test(s)?'rain':/\bsnow|winter|blizzard\b/.test(s)?'snow':
   /\bfire|ember|lava\b/.test(s)?'embers':/\bforest|fireflies|magic|sparkle\b/.test(s)?'fireflies':
   (mood==='night'||setting==='space')?'stars':'dust',
  personaName:persona?persona.name:null,personaSeed:persona?persona.seed:0}}
function cleanPrompt(t){return String(t||'')
 .replace(/^(please\s+)?(can you\s+|could you\s+)?/i,'')
 .replace(/^(make|generate|create|draw|paint|render|show|give|send|animate|turn|convert)(\s+me)?\s+/i,'')
 .replace(/^(an?\s+|the\s+)?(image|picture|photo|video|clip|movie|animation|avatar|selfie|portrait|drawing|illustration)(\s+of)?\s*/i,'')
 .replace(/\b(9\s*[:x]\s*16|16\s*[:x]\s*9|1\s*[:x]\s*1|vertical|landscape|square)\b/gi,'')
 .replace(/\b\d+(?:\.\d+)?\s*(?:s|sec|seconds?)\b/gi,'').replace(/\s{2,}/g,' ').trim()}
/* kind: image | video | img2vid | blocked | null */
function parseIntent(text,opts){opts=opts||{};var t=String(text||'').trim();if(!t)return null;
 var bad=blockedReason(t);
 if(bad)return{kind:'blocked',reason:bad,prompt:t};
 var s=t.toLowerCase(),base={camera:parseCamera(t),aspect:parseAspect(t,opts.aspect),
  duration:parseDuration(t,opts.duration)};
 if(/\b(animate|bring (it|this|the photo|the picture) to life|make (it|this) move|turn (this|it|the photo|the picture|my photo)[^.]*\b(video|clip|animation)|photo to video|image to video|img2vid)\b/.test(s))
  return Object.assign(base,{kind:'img2vid',prompt:cleanPrompt(t.replace(/\b(animate|turn|convert)\b[^.]*?\b(photo|picture|image|this|it)\b/i,''))||'cinematic slow zoom, light sweep'});
 if(/^video:\s*/i.test(t))return Object.assign(base,{kind:'video',prompt:t.replace(/^video:\s*/i,'').trim()});
 if(/\b(make|generate|create|render|shoot|film|give|show)\b[^.]{0,30}\b(video|clip|movie|animation|film)\b/.test(s)||
    /^(an?\s+)?(video|clip|movie|animation)\s+(of|about)\b/.test(s))
  return Object.assign(base,{kind:'video',prompt:cleanPrompt(t)||'cinematic scene'});
 if(/\b(show me yourself|send (me )?(a )?selfie|your selfie|your avatar|make your avatar|persona avatar|portrait of you|picture of you|photo of you|image of you)\b/.test(s))
  return Object.assign(base,{kind:'image',prompt:'cinematic portrait of the persona at sunset, mountains behind, front view',persona:true});
 if(/^image:\s*/i.test(t))return Object.assign(base,{kind:'image',prompt:t.replace(/^image:\s*/i,'').trim()});
 if(/\b(analy[sz]e|enhance|describe|read|ocr|what('s| is) in|explain)\b[^.]*\b(image|picture|photo)\b/.test(s))return null;
 if(/\b(make|generate|create|draw|paint|render|show|give|send)\b[^.]{0,30}\b(image|picture|photo|avatar|selfie|portrait|drawing|illustration)\b/.test(s)||
    /^(draw|paint|render)\s+(me\s+)?.+/.test(s)||/^(an?\s+)?(image|picture|photo|drawing|illustration)\s+of\s+/.test(s))
  return Object.assign(base,{kind:'image',prompt:cleanPrompt(t)||'cinematic portrait of the persona at sunset, mountains behind'});
 return null}
/* ---- deterministic scene plan (testable, no canvas) ---- */
function planScene(prompt,opts){opts=opts||{};
 var seed=seedFor(prompt,opts.personaSeed,opts.variation),r=rng(seed);
 var scene=parseScene(prompt,opts.persona);
 var ridge=function(n,base,amp){var p=[];for(var i=0;i<=n;i++)p.push({x:i/n,y:base+(r()-.5)*amp});return p};
 var buildings=[],trees=[],parts=[],i;
 for(i=0;i<26;i++)buildings.push({x:r(),w:.03+r()*.07,h:.18+r()*.5,win:r()});
 for(i=0;i<70;i++)trees.push({x:r(),y:.55+r()*.45,s:.5+r()});
 for(i=0;i<160;i++)parts.push({x:r(),y:r(),s:.4+r()*1.6,v:.2+r()*.8,ph:r()*6.28});
 return{seed:seed,scene:scene,prompt:String(prompt||''),
  sun:{x:.22+r()*.56,y:.16+r()*.3,r:.05+r()*.05},
  far:ridge(9,.52,.22),mid:ridge(11,.66,.2),near:ridge(13,.82,.14),
  buildings:buildings,trees:trees,parts:parts,
  figX:.38+r()*.24,figScale:.9+r()*.25,hue:r()}}
/* ---- canvas rendering ---- */
function grad(x,w,h,stops){var g=x.createLinearGradient(0,0,0,h);
 stops.forEach(function(c,i){g.addColorStop(i/(stops.length-1),c)});return g}
function ridgePath(x,pts,w,h,base,off){x.beginPath();x.moveTo(-w*.1,h);
 pts.forEach(function(p){x.lineTo(p.x*w+off,p.y*h+base)});x.lineTo(w*1.1,h);x.closePath();x.fill()}
function drawFigure(x,cx,groundY,hgt,color,rim,t){ /* stylized hero silhouette, rim-lit */
 var bob=Math.sin(t*6.28)*hgt*.006;x.save();x.translate(cx,groundY+bob);
 x.fillStyle=color;x.strokeStyle=color;x.lineCap='round';
 var head=hgt*.085;x.beginPath();x.arc(0,-hgt+head,head,0,6.29);x.fill();          // head
 x.lineWidth=hgt*.16;x.beginPath();x.moveTo(0,-hgt+head*2.1);x.lineTo(0,-hgt*.42);x.stroke(); // torso
 x.lineWidth=hgt*.075;                                                              // arms (one raised-ish)
 x.beginPath();x.moveTo(0,-hgt*.78);x.lineTo(-hgt*.24,-hgt*.5+Math.sin(t*6.28)*hgt*.02);x.stroke();
 x.beginPath();x.moveTo(0,-hgt*.78);x.lineTo(hgt*.26,-hgt*.62-Math.sin(t*6.28)*hgt*.02);x.stroke();
 x.lineWidth=hgt*.09;                                                               // legs, walking stance
 x.beginPath();x.moveTo(0,-hgt*.42);x.lineTo(-hgt*.15,0);x.stroke();
 x.beginPath();x.moveTo(0,-hgt*.42);x.lineTo(hgt*.17,-hgt*.02);x.stroke();
 x.strokeStyle=rim;x.globalAlpha=.75;x.lineWidth=Math.max(2,hgt*.012);             // rim light
 x.beginPath();x.arc(0,-hgt+head,head,3.6,5.6);x.stroke();
 x.beginPath();x.moveTo(hgt*.07,-hgt*.8);x.lineTo(hgt*.05,-hgt*.44);x.stroke();
 x.restore()}
function drawScene(x,w,h,plan,t,camera){ /* t 0..1, camera transform + parallax */
 var P=plan.scene.palette,sc=plan.scene,r=rng(plan.seed^0x9e37);
 t=t||0;camera=camera||'static';
 var scale=1.06,ox=0,oy=0;
 if(camera==='dolly in')scale=1.06+t*.22; else if(camera==='dolly out')scale=1.28-t*.22;
 else if(camera==='pan left')ox=(.5-t)*w*.09; else if(camera==='pan right')ox=(t-.5)*w*.09;
 else if(camera==='tilt up'||camera==='crane up')oy=(.5-t)*h*.07;
 else if(camera==='orbit'){ox=Math.sin(t*3.14)*w*.06;scale=1.1+Math.sin(t*3.14)*.1}
 else if(camera==='fpv drone'){scale=1.05+t*.3;oy=t*h*.05;ox=Math.sin(t*6.28)*w*.02}
 else if(camera==='handheld'||camera==='shake'){var amp=camera==='shake'?w*.012:w*.004;
   ox=(r()-.5)*amp*2+Math.sin(t*40)*amp*.4;oy=(r()-.5)*amp*2}
 x.save();x.translate(w/2+ox,h/2+oy);x.scale(scale,scale);x.translate(-w/2,-h/2);
 x.fillStyle=grad(x,w,h,P.sky);x.fillRect(-w*.15,-h*.15,w*1.3,h*1.3);
 /* celestial body + glow */
 var sunX=plan.sun.x*w,sunY=plan.sun.y*h,sunR=plan.sun.r*Math.max(w,h);
 var glow=x.createRadialGradient(sunX,sunY,0,sunX,sunY,sunR*4);
 glow.addColorStop(0,P.glow);glow.addColorStop(1,'rgba(0,0,0,0)');
 x.globalAlpha=.55;x.fillStyle=glow;x.fillRect(sunX-sunR*4,sunY-sunR*4,sunR*8,sunR*8);x.globalAlpha=1;
 x.fillStyle=P.glow;x.beginPath();x.arc(sunX,sunY,sunR*(sc.mood==='night'?.62:1),0,6.29);x.fill();
 if(sc.mood==='night'||sc.setting==='space'){x.fillStyle=P.sky[0]; /* crescent bite */
   x.beginPath();x.arc(sunX+sunR*.34,sunY-sunR*.18,sunR*.55,0,6.29);x.fill()}
 var par=function(d){return ox*d}; /* parallax: far moves least */
 if(sc.setting==='city'||sc.setting==='castle'){
   x.fillStyle=P.far;ridgePath(x,plan.far,w,h,0,par(.2));
   plan.buildings.forEach(function(b,i){var bw=b.w*w,bh=b.h*h*(i%3?1:.75),bx=b.x*w+par(.5);
     x.fillStyle=i%2?P.mid:P.far;x.fillRect(bx,h*.86-bh,bw,bh);
     if(sc.setting==='castle'){x.beginPath();x.moveTo(bx,h*.86-bh);x.lineTo(bx+bw/2,h*.86-bh-bw*.8);x.lineTo(bx+bw,h*.86-bh);x.fill()}
     x.fillStyle=sc.accent||P.glow;var wr=rng(plan.seed+i*77);
     for(var wy=0;wy<6;wy++)for(var wx=0;wx<3;wx++)if(wr()>.45)
       x.globalAlpha=.5+wr()*.5,x.fillRect(bx+bw*(.15+wx*.3),h*.86-bh+bh*(.1+wy*.14),Math.max(2,bw*.12),Math.max(2,bh*.05));
     x.globalAlpha=1});
   x.fillStyle=P.near;x.fillRect(-w*.15,h*.86,w*1.3,h*.29);
 }else if(sc.setting==='sea'){
   x.fillStyle=P.far;ridgePath(x,plan.far,w,h,-h*.06,par(.2));
   x.fillStyle=grad(x,w,h,[P.mid,P.near]);x.fillRect(-w*.15,h*.6,w*1.3,h*.55);
   x.strokeStyle=P.glow;x.globalAlpha=.5; /* sun path + wave lines */
   for(var i=0;i<26;i++){var wy=h*(.62+i*.014),wl=w*(.04+i*.012)*(0.7+0.3*Math.sin(t*6.28+i));
     x.lineWidth=Math.max(1,h*.002);x.beginPath();
     x.moveTo(sunX-wl/2+Math.sin(t*6.28+i*1.7)*w*.01,wy);x.lineTo(sunX+wl/2,wy);x.stroke()}
   x.globalAlpha=1;x.fillStyle=P.near;ridgePath(x,plan.near,w,h,h*.1,par(1));
 }else if(sc.setting==='desert'){
   x.fillStyle=P.far;ridgePath(x,plan.far,w,h,h*.04,par(.2));
   x.fillStyle=P.mid;ridgePath(x,plan.mid,w,h,h*.06,par(.5));
   x.fillStyle=P.near;ridgePath(x,plan.near,w,h,h*.08,par(1));
 }else{ /* mountain / forest / snow / road / space ground */
   x.fillStyle=P.far;ridgePath(x,plan.far,w,h,0,par(.2));
   if(sc.setting==='snow'||sc.mood==='dawn'){x.fillStyle='rgba(255,255,255,.75)';
     plan.far.forEach(function(p){if(p.y<.5){x.beginPath();x.arc(p.x*w+par(.2),p.y*h,w*.035,3.14,6.29);x.fill()}})}
   x.fillStyle=P.mid;ridgePath(x,plan.mid,w,h,0,par(.5));
   x.fillStyle=P.near;ridgePath(x,plan.near,w,h,0,par(1));
   if(sc.setting==='forest'||sc.setting==='mountain')plan.trees.forEach(function(tr){
     var tx=tr.x*w+par(.8),ty=tr.y*h,th=h*.09*tr.s;x.fillStyle=P.near;
     x.beginPath();x.moveTo(tx,ty-th);x.lineTo(tx-th*.32,ty);x.lineTo(tx+th*.32,ty);x.fill();
     x.fillRect(tx-th*.04,ty,th*.08,th*.22)});
   if(sc.setting==='road'){x.fillStyle='#101014';x.beginPath(); /* road to horizon */
     x.moveTo(w*.44,h*.62);x.lineTo(w*.56,h*.62);x.lineTo(w*.92,h*1.05);x.lineTo(w*.08,h*1.05);x.fill();
     x.fillStyle=sc.accent||'#ffd60a';
     for(var d=0;d<7;d++){var dy=h*(.65+d*.06),dw=w*(.004+d*.006);
       x.fillRect(w/2-dw/2,dy+((t*h*.06)%(h*.06)),dw,h*(.012+d*.008))}}
 }
 /* accent light band */
 if(sc.accent){x.globalAlpha=.16;x.fillStyle=sc.accent;x.fillRect(-w*.15,h*.58,w*1.3,h*.05);x.globalAlpha=1}
 /* hero figure */
 if(sc.figure)drawFigure(x,plan.figX*w+par(.9),h*.9,h*.34*plan.figScale,P.fig,sc.accent||P.glow,t);
 /* particles */
 plan.parts.forEach(function(p){var px,py;
   if(sc.particles==='rain'){px=((p.x+t*p.v*.3)%1)*w;py=((p.y+t*p.v*1.6)%1)*h;
     x.strokeStyle='rgba(200,225,255,.55)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(px-w*.008,py+h*.03);x.stroke();return}
   if(sc.particles==='snow'){px=((p.x+Math.sin(t*6.28+p.ph)*.02)%1)*w;py=((p.y+t*p.v*.25)%1)*h}
   else if(sc.particles==='embers'||sc.particles==='fireflies'){px=((p.x+Math.sin(t*6.28*p.v+p.ph)*.03)%1)*w;py=((p.y-t*p.v*.12)%1+1)%1*h}
   else if(sc.particles==='stars'){px=p.x*w;py=p.y*h*.7}
   else{px=((p.x+t*p.v*.04)%1)*w;py=p.y*h}
   var tw=sc.particles==='stars'||sc.particles==='fireflies'?.35+.65*Math.abs(Math.sin(t*6.28+p.ph)):.7;
   x.globalAlpha=tw;x.fillStyle=sc.particles==='embers'?'#ffb703':(sc.accent&&sc.particles==='fireflies'?sc.accent:'#ffffff');
   x.beginPath();x.arc(px,py,p.s*(sc.particles==='snow'?2.2:1.4),0,6.29);x.fill();x.globalAlpha=1});
 x.restore();
 /* light sweep + vignette + grain (screen space) */
 var sweep=x.createLinearGradient(w*(t*1.6-.3),0,w*(t*1.6+.1),h);
 sweep.addColorStop(0,'rgba(255,255,255,0)');sweep.addColorStop(.5,'rgba(255,255,255,.10)');sweep.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=sweep;x.fillRect(0,0,w,h);
 var vg=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.42,w/2,h/2,Math.max(w,h)*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');
 x.fillStyle=vg;x.fillRect(0,0,w,h);
 var gr=rng((plan.seed^(Math.floor(t*1000)*2654435761))>>>0);x.fillStyle='rgba(255,255,255,.05)';
 for(var g=0;g<420;g++)x.fillRect(gr()*w,gr()*h,1.3,1.3);
 if(sc.style==='noir'){x.globalCompositeOperation='saturation';x.fillStyle='#808080';x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}
 return plan}
function makeCanvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function renderImage(prompt,opts){opts=opts||{};var A=ASPECTS[opts.aspect]||ASPECTS['9:16'];
 var plan=planScene(prompt,opts),c=makeCanvas(A.iw,A.ih);
 drawScene(c.getContext('2d'),A.iw,A.ih,plan,.35,'static');
 return{canvas:c,plan:plan,dataUrl:c.toDataURL('image/jpeg',.92)}}
function pickMime(){var cands=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
 if(typeof MediaRecorder==='undefined')return null;
 for(var i=0;i<cands.length;i++)if(MediaRecorder.isTypeSupported(cands[i]))return cands[i];
 return ''}
function recordCanvas(canvas,duration,drawFrame,onProgress){return new Promise(function(res,rej){
 var mime=pickMime();if(mime===null)return rej(new Error('MediaRecorder not supported on this browser'));
 var stream=canvas.captureStream(30),rec;
 try{rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:6000000}:{videoBitsPerSecond:6000000})}
 catch(e){rec=new MediaRecorder(stream)}
 var chunks=[];rec.ondataavailable=function(e){if(e.data.size)chunks.push(e.data)};
 rec.onerror=function(e){rej(e.error||new Error('recorder error'))};
 rec.onstop=function(){var type=(rec.mimeType||mime||'video/webm').split(';')[0];
   res({blob:new Blob(chunks,{type:type}),mime:type,ext:type.indexOf('mp4')>=0?'mp4':'webm'})};
 var t0=performance.now(),dur=Math.min(10,Math.max(2,duration||6))*1000;
 rec.start(200);
 (function frame(){var el=performance.now()-t0,t=Math.min(1,el/dur);
   drawFrame(t);if(onProgress)onProgress(t);
   if(t<1)requestAnimationFrame(frame);else setTimeout(function(){rec.stop()},120)})()})}
function renderVideo(prompt,opts){opts=opts||{};var A=ASPECTS[opts.aspect]||ASPECTS['9:16'];
 var plan=planScene(prompt,opts),c=makeCanvas(A.vw,A.vh),x=c.getContext('2d');
 return recordCanvas(c,opts.duration,function(t){drawScene(x,A.vw,A.vh,plan,t,opts.camera||'dolly in')},opts.onProgress)
  .then(function(v){v.plan=plan;v.canvas=c;return v})}
function animateImage(img,prompt,opts){opts=opts||{};var A=ASPECTS[opts.aspect]||ASPECTS['9:16'];
 var plan=planScene(prompt||'cinematic',opts),c=makeCanvas(A.vw,A.vh),x=c.getContext('2d');
 var camera=opts.camera||parseCamera(prompt||'');
 return recordCanvas(c,opts.duration,function(t){
   var scale=1.08,ox=0,oy=0;
   if(camera==='dolly in')scale=1.08+t*.24;else if(camera==='dolly out')scale=1.32-t*.24;
   else if(camera==='pan left')ox=(.5-t)*A.vw*.1;else if(camera==='pan right')ox=(t-.5)*A.vw*.1;
   else if(camera==='tilt up'||camera==='crane up')oy=(.5-t)*A.vh*.08;
   else if(camera==='orbit'){ox=Math.sin(t*3.14)*A.vw*.07;scale=1.12+Math.sin(t*3.14)*.1}
   else if(camera==='fpv drone'){scale=1.06+t*.32;oy=t*A.vh*.05}
   else if(camera==='handheld'||camera==='shake'){var amp=camera==='shake'?A.vw*.012:A.vw*.004;
     ox=Math.sin(t*47)*amp;oy=Math.cos(t*39)*amp}
   var iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
   var s=Math.max(A.vw/iw,A.vh/ih)*scale,dw=iw*s,dh=ih*s;
   x.fillStyle='#000';x.fillRect(0,0,A.vw,A.vh);
   x.drawImage(img,(A.vw-dw)/2+ox,(A.vh-dh)/2+oy,dw,dh);
   /* light sweep + particles + vignette over the photo */
   var sweep=x.createLinearGradient(A.vw*(t*1.6-.3),0,A.vw*(t*1.6+.1),A.vh);
   sweep.addColorStop(0,'rgba(255,255,255,0)');sweep.addColorStop(.5,'rgba(255,255,255,.13)');sweep.addColorStop(1,'rgba(255,255,255,0)');
   x.fillStyle=sweep;x.fillRect(0,0,A.vw,A.vh);
   plan.parts.slice(0,90).forEach(function(p){
     var px=((p.x+t*p.v*.05)%1)*A.vw,py=((p.y-t*p.v*.06)%1+1)%1*A.vh;
     x.globalAlpha=.25+.55*Math.abs(Math.sin(t*6.28+p.ph));x.fillStyle='#fff';
     x.beginPath();x.arc(px,py,p.s*1.6,0,6.29);x.fill();x.globalAlpha=1});
   var vg=x.createRadialGradient(A.vw/2,A.vh/2,Math.min(A.vw,A.vh)*.42,A.vw/2,A.vh/2,Math.max(A.vw,A.vh)*.78);
   vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.4)');
   x.fillStyle=vg;x.fillRect(0,0,A.vw,A.vh);
 },opts.onProgress).then(function(v){v.plan=plan;v.canvas=c;return v})}
var api={CAMERAS:CAMERAS,STYLES:STYLES,ASPECTS:ASPECTS,hashSeed:hashSeed,rng:rng,seedFor:seedFor,
 blockedReason:blockedReason,parseCamera:parseCamera,parseAspect:parseAspect,parseDuration:parseDuration,
 parseScene:parseScene,parseIntent:parseIntent,cleanPrompt:cleanPrompt,planScene:planScene,
 drawScene:drawScene,renderImage:renderImage,renderVideo:renderVideo,animateImage:animateImage,pickMime:pickMime};
root.FlowForgeOffline=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
