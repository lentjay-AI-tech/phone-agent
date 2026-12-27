// Forge v2.0: all 17 tools + paid options, tabs, definitions, mirrors identical.
const fs=require('fs'),assert=require('assert');
const app=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const apk=fs.readFileSync(__dirname+'/../android/app/src/main/assets/index.html','utf8');
assert.strictEqual(app,apk,'app/APK mirror differs');
const ids=['voiceforge','temporalforge','geminiforge','flowforge','forgeblend','whiteboard','adforge','notebooklm','tubemagic','videoforge','fleetpost','vidiqthumb','vidiqvideo','boost','ytboost','phoneagent','reaengine','paid'];
ids.forEach(id=>assert(app.includes(`id:"${id}"`),'missing '+id));
assert(app.includes('data-def'),'long-press definitions missing');
assert(app.includes('phone.html'),'phone agent link missing');
assert(fs.existsSync(__dirname+'/../app/phone.html'),'phone.html missing');
const v=JSON.parse(fs.readFileSync(__dirname+'/../version.json','utf8'));
assert.strictEqual(v.versionCode,6);assert.strictEqual(v.versionName,'2.0');
console.log(`forge.test PASS ${ids.length}/${ids.length} tools, mirror OK, v2.0`);
