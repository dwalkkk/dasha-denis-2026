(() => {
  "use strict";
  const months = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
  const memories = months.map((month, i) => ({id:"leaf-"+String(i+1).padStart(2,"0"), chapterId:i+1, title:month, body:"", photos:[], videoSlots:[]}));
  const chapters = months.map((month,i) => ({id:i+1, year:2026, month:i+1, title:month, memoryIds:[memories[i].id], videoSlots:[]}));
  window.GAME_DATA = {title:"Даша и Денис · 2026",subtitle:"Пермь · 6 лет вместе · 2 января 2027",heroes:["Даша","Денис"],pet:"Твикс",chapters,memories,epilogue:{date:"2027-01-02",title:"2 января 2027 — 6 лет вместе",videoSlots:[]}};
  window.CHAPTERS = chapters; window.MEMORIES = memories;
})();