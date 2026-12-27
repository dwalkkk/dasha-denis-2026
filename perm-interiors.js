(() => {
  "use strict";
  // Add real rooms here; host exposes showPage / notify / play / data, without engine edits.
  window.PermInteriors={async enter(spot,host){if(await Interiors.enter(spot.id,host))return;await host.showPage({kind:"landmark",kicker:"ПЕРМЬ / МЕСТО",title:spot.label,body:"Место отмечено в зимнем атласе. Интерьер появится в следующей главе разработки.",action:"Назад на улицу"});},register:Interiors.register};
})();