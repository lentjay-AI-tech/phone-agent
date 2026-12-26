// Auto-update client: native bridge does check/download/install; web fallback checks version.json.
(function(){
 const APP_VERSION_CODE=5, APP_VERSION_NAME='1.4';
 const VERSION_URL='https://raw.githubusercontent.com/lentjay-AI-tech/phone-agent/main/version.json';
 const PERIODIC_MS=6*60*60*1000;
 function autoOn(){return localStorage.getItem('autoUpdate')!=='0'}
 function paint(){
   const v=document.getElementById('appVersion'); if(v)v.textContent='v'+APP_VERSION_NAME+' ('+APP_VERSION_CODE+')';
   const t=document.getElementById('autoUpdateToggle'); if(t)t.checked=autoOn();
 }
 async function check(manual){
   paint();
   if(window.AndroidUpdate&&AndroidUpdate.checkNow){AndroidUpdate.setAutoUpdate(autoOn());AndroidUpdate.checkNow(!!manual);return}
   try{
     let j; try{const r=await fetch(VERSION_URL+'?t='+Date.now(),{cache:'no-store'}); if(!r.ok)throw 0; j=await r.json()}catch(e){const r=await fetch('https://api.github.com/repos/lentjay-AI-tech/phone-agent/contents/version.json?ref=main',{headers:{Accept:'application/vnd.github.raw+json'}}); j=await r.json()}
     if(j.versionCode>APP_VERSION_CODE){
       if(typeof say==='function')say('⬆ Update v'+j.versionName+' available. Download: '+j.apkUrl+'\n'+(j.notes||''),false,null,{instant:true});
     } else if(manual&&typeof say==='function')say('✅ Up to date — v'+APP_VERSION_NAME,false,null,{instant:true});
   }catch(e){ if(manual&&typeof say==='function')say('Update check failed (offline?). Current v'+APP_VERSION_NAME,false,null,{instant:true}) }
 }
 function setAuto(on){localStorage.setItem('autoUpdate',on?'1':'0');paint();
   if(window.AndroidUpdate&&AndroidUpdate.setAutoUpdate)AndroidUpdate.setAutoUpdate(!!on);
   if(on)check(false)}
 window.PhoneAgentUpdate={APP_VERSION_CODE,APP_VERSION_NAME,VERSION_URL,PERIODIC_MS,check,setAuto,paint,
   isNewer:(remote,local)=>remote>local};
 document.addEventListener('DOMContentLoaded',()=>{paint();setTimeout(()=>{if(autoOn())check(false)},2500);
   setInterval(()=>{if(autoOn()&&navigator.onLine)check(false)},PERIODIC_MS);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&autoOn())check(false)})});
})();
