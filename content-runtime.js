// Shared by the game and the static text editor. Only catalogued strings are writable.
(() => {
  "use strict";
  const baseURL = new URL(".", document.currentScript.src);
  const draftKey = "dd2026_text_v1:" + baseURL.pathname;
  const localKey = draftKey + ":local";
  const source = window.LOVE_DATA;
  const rows = [], fields = new Map(), setters = new Map(), literals = new Map();
  const blank = () => ({version:1, values:{}});
  let published = blank(), active = blank();
  function add(id, group, label, value, max, setter, details={}) {
    if (typeof value !== "string") return;
    const row = {id,group,label,value,max,...details};
    if (fields.has(id)) throw Error("Повтор поля " + id);
    fields.set(id,row);
    rows.push(row);
    if (setter) setters.set(id,setter);
  }
  for (const [key,label,max] of [
    ["finaleLetter","Новогоднее письмо",20000],["finaleTitle","Заголовок письма",140],
    ["titleLeft","Заголовок слева",24],["titleRight","Заголовок справа",24],["subtitle","Подзаголовок игры",100],
    ["girlName","Имя Даши на карте",28],["boyName","Имя Дениса на карте",28]
  ]) add("meta."+key,key.startsWith("finale")?"letter":"title",label,source.meta[key],max,(data,v)=>data.meta[key]=v);
  function vk(path,label,max=500) {
    const key=path.pop();
    const parent=d=>path.reduce((o,k)=>o[k],d.vkIntro);
    add(["vk",...path,key].join("."),"vk",label,parent(source)[key],max,(data,v)=>parent(data)[key]=v);
  }
  for(const [key,label] of Object.entries({headerName:"Имя собеседника",headerStatus:"Статус",date:"Дата переписки",leftLabel:"Слева",rightLabel:"Справа",finishButton:"Кнопка продолжения",outroNote:"Подпись в конце"})) vk([key],label,180);
  source.vkIntro.initialMessages.forEach((m,i)=>vk(["initialMessages",i,"text"],(m.from==="dasha"?"Даша":"Денис")+" · "+m.time));
  source.vkIntro.turns.forEach((m,i)=>{
    vk(["turns",i,"send"],"Даша · "+m.sendTime);
    if (m.quote) vk(["turns",i,"quote"],"Цитата · "+m.sendTime);
    m.replies.forEach((r,j)=>vk(["turns",i,"replies",j,"text"],"Денис · "+r.time));
  });
  source.months.forEach((month,i)=>{
    const info={monthId:month.id,chapter:month.name};
    for (const [k,label] of Object.entries({name:"Название месяца",place:"Место",subtitle:"Подзаголовок"})) {
      add("month."+month.id+"."+k,"month",label,month[k],k==="name"?24:180,(data,v)=>data.months[i][k]=v,info);
    }
    add("voice."+month.id+".label","month","Подпись голосового",month.voice.label,120,(data,v)=>data.months[i].voice.label=v,info);
    month.memories.forEach((mem,j)=>{
      for(const k of ["caption","badge"]) add("memory."+mem.id+"."+k,"memory",mem.day+" · "+(k==="caption"?"Подпись":"Наклейка"),mem[k]??"",k==="caption"?1200:30,
        (data,v)=>data.months[i].memories[j][k]=v,{...info,memoryId:mem.id,image:mem.thumb || (mem.type==="photo"?mem.src:null)});
    });
  });
  // Source text is the identity of a shared phrase, independent of list order.
  for(const [group,label,value,who,interior] of window.DD_LINES || []) {
    const kind = ["dialog","npc"].includes(group)?"line":"copy";
    const id = kind+"."+value;
    literals.set(value,id);
    add(id,group,label,value,kind==="line"?1200:group==="sign"?64:220,null,{
      who,interior,location:interior?"room":"world",speakerLabel:group==="npc"?label:undefined
    });
  }
  function validate(doc) {
    if (doc?.version!==1 || !doc.values || typeof doc.values!=="object" || Array.isArray(doc.values))
      throw Error("Нужен файл content-overrides.json из этого редактора.");
    const result = blank();
    for (const [id,v] of Object.entries(doc.values)) {
      const row = fields.get(id);
      if (!row) throw Error("Неизвестное поле " + id.slice(0,60));
      if (typeof v!=="string" || (!v.trim() && !id.endsWith(".badge")) || v.length>row.max ||
          /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Extended_Pictographic}/u.test(v))
        throw Error("Проверьте поле «"+row.label+"». Нужен текст без эмодзи до "+row.max+" знаков.");
      result.values[id]=v;
    }
    return result;
  }
  function apply(doc) {
    active=validate(doc);
    const data=JSON.parse(JSON.stringify(source));
    for (const [id,v] of Object.entries(active.values)) setters.get(id)?.(data,v);
    window.LOVE_DATA=data;
  }
  function line(text) {
    if (typeof text!=="string") return text;
    const id=literals.get(text.trim());
    return id ? active.values[id]??text : text;
  }
  async function loadPublished() {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),6000);
    try {
      const res=await fetch(new URL("content-overrides.json",baseURL),{cache:"no-store",signal:controller.signal});
      if(!res.ok) throw Error("Не удалось загрузить опубликованные тексты.");
      return published=validate(await res.json());
    } finally {clearTimeout(timeout)}
  }
  function readDraft() {
    return validate(JSON.parse(localStorage.getItem(draftKey)||"null") ?? blank());
  }
  const combine=(base,draft)=>({version:1,values:{...base.values,...draft.values}});
  async function start() {
    if(location.protocol!=="file:") {
      try { await loadPublished(); } catch(err) { console.warn(err.message); }
    }
    let doc=published;
    try {
      if(new URLSearchParams(location.search).get("preview")==="admin" || localStorage.getItem(localKey)==="1")
        doc=combine(doc,readDraft());
    } catch(err) { console.warn(err.message); }
    apply(doc);
  }
  window.MDContent={baseURL,draftKey,localKey,blank,loadPublished,readDraft,validate,combine,start,apply,line,
    current:()=>active,catalog:()=>rows,hasOverrides:()=>Object.keys(active.values).length>0,
    lineFor:(id,text)=>active.values[id]??line(text),
    speakerName:(who,fallback)=>active.values[who==="dasha"?"meta.girlName":who==="denis"||who==="misha"?"meta.boyName":""]??fallback};
})();
