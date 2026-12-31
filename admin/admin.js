(async () => {
  "use strict";
  const $ = id => document.getElementById(id);
  const api = window.MDContent, rows = api.catalog();
  const groups = {
    letter:"Письмо", dialog:"Реплики героев", npc:"Жители и Твикс", vk:"Переписка ВК",
    sign:"Надписи на карте", quest:"Задания", month:"Календарь", memory:"Фото и видео",
    games:"Мини-игры", end:"Эпилог", title:"Заставка и имена", menu:"Меню и кнопки", changed:"Мои правки"
  };
  const names = {apartment:"Квартира",zvezda_stadium:"Стадион",magnit:"Магнит",bakery_chudo:"Пекарня",
    arena_pc:"Арена",dance_10studio:"10studio",tsum_ddx:"DDX"};
  function warn(text) {
    $("alert").textContent=text;
    $("alert").hidden=!text;
  }
  let published, draft, group="letter", current, invalid=false, stored=true;
  const base = row => published.values[row.id] ?? row.value;
  const value = row => draft.values[row.id] ?? base(row);
  const dirty = row => Object.hasOwn(draft.values,row.id);
  const label = row => [row.chapter,names[row.interior],row.label].filter(Boolean).join(" · ");
  const norm = s => s.toLowerCase().replaceAll("ё","е");
  try {
    published=await api.loadPublished();
  } catch(e) {
    warn("Не удалось получить тексты игры. Обновите страницу. "+e.message);
    return;
  }
  try {
    draft=api.readDraft();
    $("local").checked=localStorage.getItem(api.localKey)==="1";
  } catch(e) {
    draft=api.blank();
    warn("Не удалось прочитать черновик. "+e.message);
  }
  // A published draft should not reappear after a later update to the same fields.
  const before=Object.keys(draft.values).length;
  for(const row of rows) if(draft.values[row.id]===base(row)) delete draft.values[row.id];
  if(Object.keys(draft.values).length!==before) save();
  function status() {
    const n=Object.keys(draft.values).length;
    $("state").textContent=!stored?"Не сохранено":n?"Сохранено в браузере":"Без изменений";
    $("reset").disabled=!invalid && (!current || !dirty(current));
    $("discard").disabled=!n;
    $("count-changed").textContent=n;
    $("preview").disabled=invalid||!stored;
    $("manage").disabled=invalid;
    $("local").disabled=invalid||!stored;
  }
  function save() {
    try {
      localStorage.setItem(api.draftKey,JSON.stringify(draft));
      stored=true;
    } catch {
      stored=false;
      warn("Хранилище браузера недоступно. Скачайте JSON, чтобы сохранить правки.");
    }
    status();
  }
  function choose(id) {
    if(invalid) { $("text").focus(); return; }
    current=rows.find(r=>r.id===id);
    $("empty").hidden=!!current;
    $("editor").hidden=!current;
    for(const node of $("results").children) node.setAttribute("aria-current",String(node.dataset.key===id));
    if(!current)return;
    const r=current;
    $("section").textContent=groups[r.group];
    $("field").textContent=label(r);
    $("previous").textContent=base(r);
    $("original").open=false;
    $("text").value=value(r);
    $("text").rows=r.id==="meta.finaleLetter"?12:r.max<=80?2:5;
    $("photo").hidden=!r.image;
    if(r.image) $("photo").src=new URL(r.image,api.baseURL);
    $("preview").textContent=r.id.startsWith("copy.") || r.group==="vk"?"Открыть черновик ↗":"Посмотреть в игре ↗";
    paint(); status();
  }
  function paint() {
    const text=$("text").value;
    $("limit").textContent=text.length+" / "+current.max;
    $("sample").className=current.group;
    $("by").textContent=current.group==="letter"&&current.id==="meta.finaleLetter"
      ? value(rows.find(r=>r.id==="meta.finaleTitle")) : ["dialog","npc"].includes(current.group)?current.label:"";
    $("render").textContent=text;
    $("text").setAttribute("aria-invalid",String(invalid));
  }
  function render(keep=false) {
    const query=norm($("search").value.trim());
    const month=$("chapter").value;
    const hits=rows.filter(r=>query
      ? norm([groups[r.group],label(r),base(r),value(r)].join(" ")).includes(query)
      : group==="changed"?dirty(r):r.group===group && (!month || month===r.monthId));
    $("chapter").hidden=!!query || !["memory","month"].includes(group);
    $("listname").textContent=query?"Найдено · "+hits.length:groups[group];
    for (const btn of $("categories").children) btn.setAttribute("aria-pressed",String(!query && btn.dataset.group===group));
    $("results").replaceChildren();
    for(const r of hits) {
      const btn=document.createElement("button");
      btn.dataset.key=r.id;
      const title=document.createElement("strong"), body=document.createElement("span");
      title.textContent=label(r); body.textContent=value(r);
      btn.classList.toggle("changed",dirty(r));
      btn.append(title,body);
      btn.onclick=()=>{
        choose(r.id);
        if(!invalid) {document.body.classList.add("editing");document.querySelector("article").scrollTop=0;window.scrollTo(0,0);}
      };
      $("results").append(btn);
    }
    if(!hits.length) $("results").textContent=group==="changed"&&!query?"Здесь появятся изменённые тексты.":"Совпадений нет";
    choose(keep&&hits.includes(current)?current.id:hits[0]?.id);
  }
  for(const [key,name] of Object.entries(groups)) {
    const btn=document.createElement("button"), count=document.createElement("span");
    btn.dataset.group=key;
    btn.textContent=name;
    count.id="count-"+key;
    count.textContent=rows.filter(r=>r.group===key).length;
    btn.append(count);
    btn.onclick=()=>{
      if(invalid) return $("text").focus();
      group=key; $("search").value=""; $("chapter").value="";
      render(); $("results").scrollTop=0;
    };
    $("categories").append(btn);
  }
  $("chapter").add(new Option("Все месяцы",""));
  for (const m of window.LOVE_DATA.months) $("chapter").add(new Option(m.name,m.id));
  $("chapter").onchange=$("search").oninput=()=>{if(!invalid)render()};
  $("back").onclick=()=>{if(!invalid){document.body.classList.remove("editing");render(true)}};
  $("text").oninput=()=>{
    const r=current, v=$("text").value;
    try {
      api.validate({version:1,values:{[r.id]:v}});
      invalid=false; warn("");
      if(v===base(r)) delete draft.values[r.id];
      else draft.values[r.id]=v;
      save();
      const btn=$("results").querySelector('[aria-current="true"]');
      if(btn) {
        btn.lastChild.textContent=v;
        btn.classList.toggle("changed",dirty(r));
      }
    } catch(e) {
      invalid=true; warn(e.message); status();
      $("state").textContent="Исправьте текст";
    }
    $("search").disabled=$("chapter").disabled=invalid;
    paint();
  };
  $("reset").onclick=()=>{
    $("text").value=base(current);
    $("text").oninput();
    if(group==="changed")render(true);
  };
  $("preview").onclick=()=>{
    const url=new URL(api.baseURL);
    url.searchParams.set("preview","admin");
    if (current.group==="vk") url.searchParams.set("vk","1");
    else if (!current.id.startsWith("copy.") && !["meta.girlName","meta.boyName"].includes(current.id))
      url.searchParams.set("field",current.id);
    else if(["sign","quest","games"].includes(current.group)||current.id.endsWith("Name")) url.searchParams.set("screen","map");
    else if(current.group==="end") url.searchParams.set("screen","finale");
    window.open(url,"_blank","noopener");
  };
  $("local").onchange=()=>{
    try {
      localStorage.setItem(api.localKey,$("local").checked?"1":"0");
      $("state").textContent="Обновите вкладку игры";
    } catch { $("local").checked=false;warn("Браузер запретил запись."); }
  };
  $("manage").onclick=()=>{
    $("changes").textContent="Изменённых полей в черновике — "+Object.keys(draft.values).length;
    $("notice").textContent="";
    $("publish").showModal();
  };
  $("download").onclick=async()=>{
    try {
      const latest=await api.loadPublished();
      const conflict=rows.some(r=>dirty(r) && base(r)!==(latest.values[r.id]??r.value) && value(r)!==(latest.values[r.id]??r.value));
      if(conflict&&!confirm("Те же поля уже изменены на сайте. Использовать для них ваш вариант?"))return;
      const doc=api.combine(latest,draft);
      const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)+"\n"],{type:"application/json"}));
      const a=document.createElement("a");
      a.href=url;a.download="content-overrides.json";a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      $("notice").textContent="Файл подготовлен. Загрузите его на GitHub.";
    } catch(e) { $("notice").textContent=e.message; }
  };
  $("import").onclick=()=>$("file").click();
  $("file").onchange=async()=>{
    const file=$("file").files[0];
    if(!file)return;
    try {
      if(file.size>2e6)throw Error("Файл больше 2 МБ.");
      const next=api.validate(JSON.parse(await file.text()));
      if(Object.keys(draft.values).length&&!confirm("Заменить текущий черновик содержимым файла?"))return;
      draft=api.blank();
      for(const row of rows) {
        const v=next.values[row.id]??row.value;
        if(v!==base(row))draft.values[row.id]=v;
      }
      save();$("publish").close();document.body.classList.remove("editing");$("categories").lastChild.click();
    } catch(e){$("notice").textContent="Импорт отменён. "+e.message}
    finally{$("file").value=""}
  };
  $("discard").onclick=()=>{
    if(!confirm("Удалить все местные правки и вернуть опубликованные тексты?")) return;
    draft=api.blank();save();render(true);$("publish").close();
  };
  render();status();
})().catch(err=>{document.getElementById("state").textContent="Ошибка загрузки";console.error(err)});
