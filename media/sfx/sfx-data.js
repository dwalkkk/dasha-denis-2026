(() => {
  "use strict";
  // Resolve only the declared recording sets; alternate takes rotate, never synthesize notes.
  const bank=window.SFX_COZY_CATALOG,indices=new Map();
  window.SFX_DATA=Object.freeze({events:Object.keys(bank),take(key){const set=bank[key];if(!set||!set.length)return null;const i=(indices.get(key)||0)%set.length;indices.set(key,(i+1)%set.length);return set[i];}});
})();