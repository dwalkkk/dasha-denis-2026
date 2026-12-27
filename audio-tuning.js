(() => {
  "use strict";
  const defaults={master:.75,footsteps:.48,ui:.64,world:.5};
  const mix={...defaults};
  // Opt-in per-page preview; no persistent debug state. Setters affect playing sources immediately.
  if(new URLSearchParams(location.search).get("audioDebug")==="1"){
    const details=document.createElement("details");details.id="mix-preview";const caption=document.createElement("summary");caption.textContent="Микшер";details.append(caption);
    for(const [key,name] of Object.entries({master:"Общий",footsteps:"Шаги",ui:"Меню",world:"Окружение"})){const l=document.createElement("label"),a=document.createElement("input");a.type="range";a.min="0";a.max="1";a.step=".01";a.value=mix[key];l.textContent=name+" ";l.append(a);details.append(l);a.oninput=()=>{mix[key]=Number(a.value);window.dispatchEvent(new Event("dd-mix"));};}
    document.body.append(details);
  }
  window.FoleyMix=Object.freeze({values:mix,defaults:Object.freeze(defaults)});
})();