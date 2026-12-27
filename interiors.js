(() => {
  "use strict";
  // Generic room registry; no addresses, personal interiors or old save data.
  const rooms=new Map();
  function register(id,room){if(!id||rooms.has(id)||typeof room.enter!=="function")throw Error("Invalid room: "+id);rooms.set(id,room);}
  window.Interiors=Object.freeze({register,get:id=>rooms.get(id),ids:()=>Array.from(rooms.keys()),async enter(id,host){const room=rooms.get(id);if(!room)return false;await room.enter(host);return true;}});
})();