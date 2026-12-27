(() => {
  "use strict";
  // The host opens the Heart first, then awaits this hook before returning to the map.
  window.ProposalEpilogue = {async start({showPage,data}) {
    await showPage({kind:"epilogue",kicker:"ПОСЛЕСЛОВИЕ / 2027",title:data.epilogue.title,body:"Первая прогулка по атласу завершена. К главам можно вернуться на карте.",action:"Вернуться на площадь"});
  }};
})();