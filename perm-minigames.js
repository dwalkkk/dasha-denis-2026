(() => {
  "use strict";
  // Stable adapter for a room's animation loop. Anchor values belong to that room.
  const ids=["bar","bench","treadmill","true_machine","kettlebell"];
  const providers=new Map(ids.map(id=>[id,window.GymCanvasGames]));
  function register(id,api){if(!api||!["create","hit","update"].every(k=>typeof api[k]==="function"))throw Error("Invalid activity");providers.set(id,api);}
  function start(id,spot={}){const api=providers.get(id);if(!api)return null;const state=api.create({...spot,gameId:id});return {state,update:dt=>api.update(state,dt),hit:()=>api.hit(state),draw:(ctx,t)=>api.drawWidget?.(ctx,state,t),prompt:touch=>api.getPromptInfo?.(state,touch)};}
  window.PermMinigames=Object.freeze({register,start,ids:()=>Array.from(providers.keys())});
})();