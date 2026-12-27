(() => {
  "use strict";
  let ac=null,enabled=true,serial=0,offlineBank=null;
  const buffers=new Map(),voices=new Set(),gains=new Map(),stats={played:0,failed:0,transport:null,last:null};
  function bus(key){return key.startsWith("step_")?"footsteps":key.startsWith("ui_")||key==="paper"?"ui":"world";}
  function gain(group){const mix=FoleyMix.values;return enabled?mix.master*mix[group]:0;}
  function sync(){for(const [group,node] of gains)node.gain.value=gain(group);for(const v of voices)if(v.el)v.el.volume=gain(v.group);}
  function unlock(){if(!enabled)return;try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!ac){ac=new C();for(const k of ["footsteps","ui","world"]){const n=ac.createGain();n.connect(ac.destination);gains.set(k,n);}sync();}if(ac&&ac.state==="suspended")ac.resume().catch(()=>{});}catch{ac=null;}}
  async function offline(){if(window.SFX_OFFLINE)return window.SFX_OFFLINE;if(!offlineBank)offlineBank=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="media/sfx/sfx-offline.js?v=1";s.onload=()=>resolve(window.SFX_OFFLINE);s.onerror=()=>{offlineBank=null;reject(Error("Offline sound bank unavailable"));};document.head.append(s);});return offlineBank;}
  function remember(path){if(!buffers.has(path)){const job=(async()=>{let response;if(location.protocol!=="file:"){try{response=await fetch(path);if(!response.ok)response=null;}catch{}}if(!response){const data=(await offline())[path];if(!data)throw Error("Unknown recording");response=await fetch(data);}return ac.decodeAudioData(await response.arrayBuffer());})();buffers.set(path,job);job.catch(()=>buffers.delete(path));}return buffers.get(path);}
  function stop(v){try{if(v.el){v.el.pause();v.el.removeAttribute("src");}else v.source.stop();}catch{}voices.delete(v);}
  async function play(key){if(!enabled)return false;const path=SFX_DATA.take(key);if(!path)return false;const group=bus(key),epoch=serial;try{
    if(ac){let buffer=null;try{buffer=await remember(path);}catch{}if(buffer){if(!enabled||epoch!==serial)return false;const source=ac.createBufferSource(),v={source,group};source.buffer=buffer;source.connect(gains.get(group));source.onended=()=>{source.disconnect();voices.delete(v);};if(voices.size>=8)stop(voices.values().next().value);voices.add(v);source.start();stats.played++;stats.last=key;stats.transport="web";return true;}}
    if(!enabled||epoch!==serial)return false;const el=new Audio(location.protocol==="file:"?(await offline())[path]:path);el.volume=gain(group);const v={el,group};if(voices.size>=8)stop(voices.values().next().value);voices.add(v);el.onended=el.onerror=()=>voices.delete(v);try{await el.play();}catch(e){stop(v);throw e;}stats.played++;stats.last=key;stats.transport="element";return true;
  }catch{stats.failed++;return false;}}
  function setEnabled(on){enabled=Boolean(on);if(!enabled){serial++;for(const v of Array.from(voices))stop(v);}sync();}
  window.addEventListener("dd-mix",sync);
  window.Foley=Object.freeze({unlock,play,setEnabled,stats:()=>({...stats,enabled})});
})();