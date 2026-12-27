(() => {
  "use strict";
  // A new game waits for this promise; resuming an existing walk does not replay the intro.
  window.VKIntro = {async start({layer,reducedMotion}) {
    layer.textContent="ПЕРМЬ / ЯНВАРЬ 2026";layer.hidden=false;
    try{if(!reducedMotion)await new Promise(resolve=>setTimeout(resolve,240));}finally{layer.hidden=true;layer.replaceChildren();}
  }};
})();