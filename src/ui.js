"use strict";
// All fields originating from the player's archive are displayed as plain text.
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const html=(v="")=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>v==null||v===""?"—":Number(v).toLocaleString("zh-CN");
const qty=v=>v==null?"待核":num(v);
const read=(fd,key)=>String(fd.get(key)??"").trim();
function numberOf(v,lo=0,max=1e9) {
  if(v==null||String(v).trim()==="")return null;
  const n=Number(v);
  MT.check(Number.isSafeInteger(n)&&n>=lo&&n<=max,"请填写范围内的整数，未知数量可留空。");
  return n;
}
const valueOf=(fd,key,...limits)=>numberOf(read(fd,key),...limits);
const clone=x=>JSON.parse(JSON.stringify(x));
const unique=arr=>Array.from(new Set(arr));
const uid=()=> "u"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);
const hit=(row,s)=>s.trim().toLowerCase().split(/\s+/).every(x=>JSON.stringify(row).toLowerCase().includes(x));
const day=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
const icons={
 home:"M3 3H10V10H3Z M14 3H21V7H14Z M3 14H10V21H3Z M14 11H21V21H14Z",
 hero:"M8 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M1.5 21v-2a6.5 6.5 0 0 1 13 0v2 M16 3a4 4 0 0 1 0 7.6 M17 13a6 6 0 0 1 5 6v2",
 gear:"M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z M12 7v10 M7 12h10",
 gem:"M2 9 7 3H17L22 9 12 21Z M2 9H22 M7 3l5 18 5-18",
 stock:"M3 7 12 2 21 7V17L12 22 3 17Z M3 7l9 5 9-5 M12 12v10 M7 5l9 5",
 budget:"M5 2h14v20H5Z M8 6h8v3H8Z M9 13h.1 M12 13h.1 M15 13h.1 M9 17h.1 M12 17h.1 M15 17h.1",
 team:"M3 8h6v8H3Z M15 2h6v6h-6Z M15 16h6v6h-6Z M9 12h3V5h3 M12 12v7h3",
 battle:"M4 3h4L20 15l-4 4L4 7Z M13 20l8-8 M18 17l4 4 M20 3h-4L14 5 M4 12l7 8 M9 14l-7 7 M20 3v4l-3 3",
 boss:"M4 5h16v16H4Z M8 3v4 M16 3v4 M4 10h16 M8 14h.1 M12 14h.1 M16 14h.1 M8 17h.1 M12 17h.1",
 book:"M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15",
 help:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 18h.1",
 save:"M4 4h13l3 3v13H4Z M8 4v6h8V4 M8 20v-6h8v6",
 plus:"M5 12h14 M12 5v14",go:"M4 12h16 M14 6l6 6-6 6",x:"M6 6l12 12 M6 18 18 6",
 edit:"M5 15 17 3l4 4L9 19l-6 2Z M14 6l4 4", down:"M12 3v12 M6 9l6 6 6-6 M4 14v6h16v-6",
 pet:"M6 17c6-12 12-3 12 0 1 6-5 3-6 3s-7 3-6-3Z M6 6a2 3 0 1 0 4 0 2 3 0 1 0-4 0 M14 6a2 3 0 1 0 4 0 2 3 0 1 0-4 0 M1 11a2 2.5 0 1 0 4 0 2 2.5 0 1 0-4 0 M19 11a2 2.5 0 1 0 4 0 2 2.5 0 1 0-4 0",
 clock:"M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M12 7v5l4 2",
 play:"M5 3 20 12 5 21Z",back:"M19 12H5 M11 6l-6 6 6 6"
};
function icon(name,size=18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||icons.gem}"/></svg>`;
}
const btn=(label,act,key="",style="soft",symbol="")=>`<button type="button" class="btn ${style}" data-act="${act}" data-key="${html(key)}">${symbol?icon(symbol,16):""}${html(label)}</button>`;
const tag=(s,tone="")=>`<span class="tag ${tone}">${html(s)}</span>`;
const empty=(s,action="")=>`<div class="empty">${html(s)}${action}</div>`;
const panel=(title,body,tools="",extra="")=>`<section class="panel ${extra}"><div class="panel-title"><h2>${html(title)}</h2>${tools}</div>${body}</section>`;
const bar=(title,sub,tools="")=>`<div class="bar"><div><h1>${html(title)}</h1><p>${html(sub)}</p></div><div class="actions">${tools}</div></div>`;
const tile=(label,value,caption,kind)=>`<div class="tile"><span>${icon(kind,18)}${html(label)}</span><strong>${html(value)}</strong><small>${html(caption)}</small></div>`;
const table=(headers,rows,cls="")=>`<div class="tablewrap" tabindex="0" role="region" aria-label="${html(headers.join("、"))}"><table class="${cls}"><thead><tr>${headers.map(x=>`<th>${html(x)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const field=(label,name,v="",options={})=>{
  const {type="text",min=0,max=1e9,placeholder="",required=false,wide=false,list="",limit=60,attr=""}=options;
  return `<label class="field ${wide?"full":""}"><span>${html(label)}</span><input type="${type}" name="${html(name)}" value="${html(v)}" placeholder="${html(placeholder)}" ${type==="number"?`min="${min}" max="${max}" step="1" inputmode="numeric"`:`maxlength="${limit}"`} ${required?"required":""} ${list?`list="${list}"`:""} ${attr}></label>`;
};
const numberField=(label,name,v,opts={})=>field(label,name,v,{type:"number",...opts});
const options=(opts,v)=>opts.map(o=>{
  const [key,label]=Array.isArray(o)?o:[o,o];
  return `<option value="${html(key)}" ${String(v)===String(key)?"selected":""}>${html(label)}</option>`;
}).join("");
const choose=(label,name,opts,v,attr="")=>`<label class="field"><span>${html(label)}</span><select name="${html(name)}" ${attr}>${options(opts,v)}</select></label>`;
const area=(label,name,v="",hint="",n=2)=>`<label class="field full"><span>${html(label)}</span><textarea name="${html(name)}" rows="${n}" maxlength="2000" placeholder="${html(hint)}">${html(v)}</textarea></label>`;
const dataList=(id,opts)=>`<datalist id="${id}">${opts.map(k=>`<option value="${html(k)}"></option>`).join("")}</datalist>`;
const search=(hint,value,what)=>`<input class="search" type="search" data-input="${what}" aria-label="${html(hint)}" placeholder="${html(hint)}" value="${html(value)}">`;
const money=items=>Object.entries(items).map(([k,v])=>html(k)+" × "+num(v)).join("　");
const small=s=>`<small>${html(s)}</small>`;
const formGrid=code=>`<div class="formgrid">${code}</div>`;
const caption=t=>`<p class="muted">${html(t)}</p>`;
const ident=(s,i)=>`<span class="avatar tone${Math.abs(i)%6}">${html(Array.from(s||"？")[0])}</span>`;

const storageKey="mt-team-planner.public.v1", previousKey=storageKey+".previous";
let db=MT.fresh(),currentRaw=null,storageOK=true,damaged=false,conflict=false,isDemo=false;
let route="home",cardId="",section="materials",teamIndex=0;
const filters={heroes:"",inventory:"",guide:"",battle:"",gear:""};
const actions={},inputs={},changes={};
const heroBy=id=>db.heroes.find(h=>h.id===id);
const labelFor=h=>h?h.name+(h.alias?" · "+h.alias:"")+(db.heroes.some(c=>c!==h&&c.id!==h.id&&c.name===h.name&&c.alias===h.alias)?" #"+(db.heroes.findIndex(c=>c.id===h.id)+1):""):"空位";
const heroOptions=()=>db.heroes.map(h=>[h.id,labelFor(h)]);
const selected=()=>heroBy(cardId)||db.heroes[0];
const editor=$("#editor");
let toastId;
function toast(s){
  clearTimeout(toastId);
  const n=$("#notice");n.textContent=s;n.hidden=false;
  toastId=setTimeout(()=>{n.hidden=true;},3300);
}
function problem(error){
  const s=error?.message||"操作失败，请检查输入。";
  const el=editor.querySelector("[role=alert]");
  if(!editor.open||!el)return toast(s);
  el.hidden=false;el.textContent=s;el.scrollIntoView({block:"nearest"});
}
function dialog(title,body,onSave=null,label="保存",wide=false,danger=false){
  if(editor.open)editor.close();
  editor.className=wide?"large":"";
  editor.innerHTML=`<form autocomplete="off">
    <div class="dialog-head"><h2 id="dialog-title">${html(title)}</h2>
    <button type="button" class="cross" data-act="close" aria-label="关闭">${icon("x")}</button></div>
    <div class="dialog-body">${body}</div><div class="dialog-foot">
      <div class="alert" role="alert" hidden></div>
      ${btn(onSave?"取消":"关闭","close")}
      ${onSave?`<button class="btn ${danger?"danger":"primary"}" type="submit">${html(label)}</button>`:""}
    </div></form>`;
  const form=editor.querySelector("form");
  form.onsubmit=event=>{
    event.preventDefault();
    try{
      if(onSave&&onSave(new FormData(form))===false)return;
      if(form.isConnected)editor.close();
    }catch(e){problem(e);}
  };
  editor.showModal();
  editor.querySelector(".dialog-body").scrollTop=0;
}
actions.close=()=>editor.close();
function confirmChange(title,message,fn,label="确认删除"){
  dialog(title,caption(message),fn,label,false,true);
}
function parseArchive(s){
  let data;
  try{data=JSON.parse(s.replace(/^\uFEFF/,""));}catch{throw new Error("文件不是有效的 JSON 备份。");}
  return MT.validate(data);
}
function loadMine(){
  isDemo=false;conflict=false;damaged=false;currentRaw=null;storageOK=true;
  db=MT.fresh();
  try{currentRaw=localStorage.getItem(storageKey);}
  catch{storageOK=false;return;}
  if(currentRaw!==null){
    try{db=parseArchive(currentRaw);}catch{damaged=true;}
  }
}
function resetView(){
  cardId="";route="home";section="materials";teamIndex=0;
  for(const k in filters)filters[k]="";
}
function saveData(next,message="已保存",replace=false){
  MT.validate(next);
  const raw=JSON.stringify(next);
  if(!isDemo&&storageOK){
    MT.check(!damaged||replace,"原存档异常。请先导出原文件，再从备份恢复。");
    let last;
    try{last=localStorage.getItem(storageKey);}catch{throw new Error("读取失败。请导出备份，并允许浏览器使用本地存储。");}
    if(last!==currentRaw){
      conflict=true;render();
      throw new Error("另一个页面已更新。请先重新载入，避免覆盖。");
    }
    try{
      if(currentRaw!==null&&currentRaw!==raw)localStorage.setItem(previousKey,currentRaw);
      localStorage.setItem(storageKey,raw);
    }catch{
      throw new Error("浏览器未能写入，原档案仍保留。请检查空间与本地存储权限。");
    }
    currentRaw=raw;damaged=false;
  }
  db=next;
  if(replace)resetView();
  render();
  toast(isDemo?"已更新演示，退出后丢弃":storageOK?message:"临时记录已更新，关闭前请导出备份");
}
function commit(fn,message){
  const next=clone(db);fn(next);saveData(next,message);
}
function download(s,mime,name){
  const url=URL.createObjectURL(new Blob([s],{type:mime}));
  const a=document.createElement("a");
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportJSON(){
  download(damaged&&!isDemo?currentRaw:JSON.stringify(db,null,2),"application/json",
    "MT-"+(isDemo?"demo":damaged?"raw":"backup")+"-"+day()+".json");
}
function reviewImport(data,previous=false){
  MT.check(!isDemo,"请先退出演示。");
  const info=`含 ${data.heroes.length} 位英雄、${Object.keys(data.stock).length} 项库存、${data.plan.length} 个升级目标和 ${data.battles.length} 场战报。`;
  dialog(previous?"恢复上一次保存":"确认导入备份",
    `<p>${info}</p><div class="alert">将整体替换当前档案（现有 ${db.heroes.length} 位英雄），包含队伍、笔记与自定义规则。请先另存备份。</div>
    <div class="actions">${btn("先导出当前档案","export","","soft","down")}</div>`,
    ()=>saveData(data,"档案已恢复",true),"确认替换",false,true);
}
function backup(){
  let previous=null;
  if(!isDemo&&storageOK){
    try{previous=localStorage.getItem(previousKey);}catch{}
  }
  dialog("备份与恢复",`<h3>${isDemo?"虚构演示":"我的本地档案"}</h3>
    ${caption("数据留在当前浏览器中，换位置、换浏览器或清除网站数据都可能让存档不可见。建议定期导出。")}
    <div class="actions">${btn(damaged&&!isDemo?"导出原文件":isDemo?"导出演示数据":"导出 JSON 备份","export","","primary","down")}</div>
    <div class="tip">导出文件是明文，可能包含私人备注和对战记录。分享工具时只发送干净的安装包。</div>
    ${isDemo?caption("退出演示后可导入个人档案。"):`<h3>从文件恢复</h3>${caption("选择本工具生成的 JSON 文件。核对条数并确认后才会替换。")}
    <label class="field file"><span>选择本地备份</span><input type="file" accept=".json,application/json" data-change="import"></label>
    ${previous?`<div class="actions">${btn("恢复上次保存前的版本","undo","","soft","back")}</div>`:""}`}`);
}
Object.assign(actions,{backup,export:exportJSON,undo:()=>reviewImport(parseArchive(localStorage.getItem(previousKey)),true),
  demo:()=>{MT.check(storageOK,"临时模式下请先导出，刷新后再体验演示。");isDemo=true;db=MT.demo();resetView();render();window.scrollTo(0,0);},
  reload:()=>{loadMine();resetView();render();window.scrollTo(0,0);},
  exit:()=>actions.reload()
});
changes.import=async el=>{
  const f=el.files[0];if(!f)return;
  el.value="";
  try{
    MT.check(f.size<=16*1024*1024,"备份超过 16 MB，请检查文件。");
    const data=parseArchive(await f.text());
    if(editor.open&&el.isConnected)reviewImport(data);
  }catch(e){problem(e);}
};
window.addEventListener("storage",e=>{
  if(!isDemo&&storageOK&&(e.key===storageKey||e.key===null)){
    conflict=true;render();
  }
});
