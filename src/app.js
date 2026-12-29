"use strict";
const pages={
  home:["总览",homePage],hero:["英雄档案",heroesPage],gear:["装备与配宠",gearPage],
  stock:["背包与配方",stockPage],budget:["升级预算",budgetPage],
  team:["阵容试算",teamPage],battle:["战斗复盘",battlesPage],boss:["世界首领",bossPage],book:["机制手册",bookPage]
};
const groups=[["我的档案",["home","hero","gear"]],["培养计划",["stock","budget"]],["对战研究",["team","battle","boss","book"]]];
function emblem(){
  return `<svg class="crest" width="42" height="46" viewBox="0 0 42 46" fill="none" aria-hidden="true">
    <path d="M21 2 39 9v14q-2 13-18 21Q5 36 3 23V9Z" fill="#31b9a8"/>
    <path d="M21 7 34 12v11q-2 10-13 16Z" fill="#197970"/>
    <path d="m10 26 3-13 8 9 8-9 3 13-5 2-1-6-5 6-5-6-1 6Z" fill="#f5fffa"/>
  </svg>`;
}
function shell(){
  $("#rail").innerHTML=`<div class="brand">${emblem()}<div>MT 队伍手册<small>TEAM PLANNER</small></div></div>
    <nav>${groups.map(([title,ids])=>`<section><h4>${title}</h4>${ids.map(id=>`<button type="button" data-act="go" data-key="${id}">${icon(id,19)}${pages[id][0]}</button>`).join("")}</section>`).join("")}</nav>
    <div class="rail-foot">${btn("使用说明","help","","text","help")}<small>离线版　v1.0.0</small></div>`;
}
function render(){
  const name=pages[route][0];
  document.title=name+" · MT 队伍手册";
  $$("#rail nav button").forEach(b=>{if(route===b.dataset.key)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  const status=isDemo?"演示模式":conflict?"存档已变化":damaged?"存档异常":storageOK?"本机存储":"临时模式";
  $("#toolbar").innerHTML=`<div class="crumb">${icon("book",18)}<span>队伍手册</span> / <b>${name}</b></div>
    <div class="actions"><span class="state ${isDemo||conflict||!storageOK||damaged?"warn":""}">${status}</span>
      ${btn("使用说明","help","","text mobile-help","help")}${isDemo?btn("退出演示","exit","","soft small","back"):""}
      ${btn("备份与恢复","backup","","outline small","save")}</div>`;
  const notice=isDemo?"正在使用虚构数据。修改仅供练习，退出或刷新即可回到个人档案。":
    conflict?"其他页面已更新本机档案，请重新载入再修改。":
    damaged?"无法读取原档案，已暂停保存。请从备份与恢复中导出原文件，再恢复有效备份。":
    !storageOK?"浏览器无法使用本地存储。关闭前请导出 JSON 备份。":"";
  $("#page").innerHTML=(notice?`<div class="banner">${icon("help",16)}<span>${notice}</span>${conflict&&!isDemo?btn("重新载入","reload","","soft small","back"):""}</div>`:"")+pages[route][1]();
}
function welcomeGraphic(){
  return `<svg class="welcome-art" viewBox="0 0 310 224" fill="none" aria-hidden="true">
    <circle cx="159" cy="112" r="99" stroke="#a1dbc8" stroke-dasharray="4 6"/>
    <circle cx="159" cy="112" r="82" fill="#c4eddf"/>
    <path d="m159 20 69 25v58q-2 62-69 97-67-35-69-97V45Z" fill="#123948"/>
    <path d="m159 31 59 22v50q-3 55-59 85-56-30-59-85V53Z" fill="#34a997"/>
    <path d="m159 31 59 22v50q-3 55-59 85Z" fill="#1b8078"/>
    <path d="m159 60 39 40-39 53-39-53Z" fill="#ffda8c"/>
    <path d="m159 60 17 40h-34Z" fill="#fff4d4"/>
    <path d="m159 153 17-53h-34Z" fill="#f8b65d"/>
    <path d="m159 153 17-53h22Z" fill="#e9964e"/>
    <path d="M66 47v24m-12-12h24m166 89v30m-15-15h30" stroke="#3cae98" stroke-width="4" stroke-linecap="round"/>
    <path d="m241 51 7 16 16 7-16 7-7 16-7-16-16-7 16-7ZM70 126l6 12 12 6-12 6-6 12-6-12-12-6 12-6Z" fill="#f4b459"/>
    <circle cx="49" cy="97" r="4" fill="#69c7ad"/><circle cx="259" cy="116" r="5" fill="#69c7ad"/>
  </svg>`;
}
function firstRun(){
  const steps=[
    ["hero","添加你的英雄","只填名字就能建档，攻血、天赋和装备可以慢慢补齐。","heroEdit","","开始录入"],
    ["stock","核对背包","填入材料和自选礼包数量，按版本核对配方单价。","go","stock","打开背包"],
    ["budget","选择目标品质","从已登记的装备开始，合并计算材料和礼包缺口。","go","budget","查看预算"]
  ];
  return `<div class="welcome"><div><div class="eyebrow">${icon("gem",17)}离线队伍管理</div>
    <h1>建立你的第一支队伍</h1>
    <p>记录英雄和装备，试算宝石与升级材料。<br>数据保存在你的浏览器中，可以随时导出。</p>
    <div class="actions">${btn("添加英雄","heroEdit","","primary","plus")}${storageOK?btn("体验演示","demo","","white","play"):""}</div>
    </div>${welcomeGraphic()}</div>
    <div class="between heading"><h2>从这里开始</h2>${btn("已有备份？导入档案","backup","","text","save")}</div>
    <div class="steps">${steps.map(([ic,t,sub,a,k,l],i)=>`<section><div class="between"><div class="square">${icon(ic,23)}</div><b>0${i+1}</b></div>
       <h3>${t}</h3><p>${sub}</p>${btn(l,a,k,"text","go")}</section>`).join("")}</div>
    <div class="quiet">${icon("help",19)}<span>不连接游戏，所有变更仅记录在手册。换电脑前先导出备份。</span>${btn("使用说明","help","","text")}</div>`;
}
function homePage(){
  if(!db.heroes.length&&!Object.keys(db.stock).length&&!db.plan.length&&!db.battles.length&&
     !db.boss.some(x=>Object.values(x).some(v=>v!==""&&v!==null)))return firstRun();
  const b=MT.budget(db),cards=[...db.heroes].sort((a,b)=>(b.power||0)-(a.power||0));
  const first=cards[0],max=first?.power||1;
  const count=f=>cards.filter(f).length;
  const sum=k=>cards.reduce((v,h)=>v+MT.summary(h)[k],0);
  const stats=`<div class="tiles">${tile("英雄档案",cards.length,count(h=>h.hp&&h.atk)+" 位已核对攻血","hero")}
    ${tile("登记装备",sum("worn"),count(h=>MT.summary(h).worn===6)+" 位已记全六件","gear")}
    ${tile("镶嵌宝石",sum("used"),sum("free")+" 个空孔可用","gem")}
    ${tile("已配宠物",count(h=>h.pet),count(h=>!h.pet)+" 位未记录宠物","pet")}</div>`;
  const power=cards.slice(0,5).map((h,i)=>`<button type="button" class="power-row" data-act="detail" data-key="${html(h.id)}">
    ${ident(h.name,db.heroes.indexOf(h))}<span>${html(labelFor(h))}${small(h.role||"未分类")}</span>
    <progress value="${h.power||0}" max="${max}"></progress><b>${num(h.power)}</b></button>`).join("");
  const p=b.chosen.length?`<div class="forecast"><div>${small("还需补包")}<strong>${b.stale.length?"待核":qty(b.extra)}</strong></div>
    <div>${small("现有可用")}<strong>${num(b.used)}</strong></div></div>
    <div class="between">${small("按材料分配")}${tag(db.prices==="text"?"物品详情":"选择预览")}</div>
    ${b.lines.slice(0,4).map(r=>`<div class="allocation"><span>${html(r.name)}</span>${small("缺 "+qty(r.gap))}<b>${r.want==null?"待核":num(r.want)+" 包"}</b></div>`).join("")}`:
    empty(b.stale.length?"目标已失效，请重新选择。":"从一件装备开始试算。",btn("选择装备","target","","soft","plus"));
  const rows=cards.slice(0,8).map(h=>{
    const s=MT.summary(h);
    return [`<strong>${html(labelFor(h))}</strong>`,num(h.hp),num(h.atk),s.worn+" / 6",s.used+" 颗",tag(s.free+" 孔",s.free?"amber":""),
      html(h.pet?.name||"—"),btn("查看","detail",h.id,"text","go")];
  });
  return bar("队伍总览","快速查看培养进度与升级缺口。",(!isDemo&&storageOK?btn("体验演示","demo","","soft","play"):"")+btn("添加英雄","heroEdit","","primary","plus"))+
    stats+`<div class="split home-split">${panel("单卡战力",power||empty("请先添加英雄。"),btn("全部英雄","go","hero","text","go"))}
      ${panel("升级预算 · "+db.plan.length+" 项",p,btn("预算明细","go","budget","text","go"))}</div>`+
    panel("装备与配宠",rows.length?table(["英雄","生命","攻击","装备","宝石","空孔","宠物","操作"],rows):empty("暂无英雄。"),btn("查看装备","go","gear","text","go"));
}


function help(){
  dialog("使用说明",`<div class="help">
    <h3>1　建立档案</h3>
    <p>添加英雄后，在「装备与配宠」记录六个部位、孔位和宠物。手工填写游戏显示的生命、攻击和战力，装备属性不会自动重复计入。英雄重名时可添加别名。</p>
    <h3>2　从背包算到目标</h3>
    <p>在「背包与配方」填入库存。确认没有填 0，暂时不清楚就留空。检查当前版本的配方和礼包规格，再到「升级预算」选择装备和目标品质。</p>
    <p>演示中两件装备合计需要 1,000 枚神器晶体，扣除 410 枚后差 590 枚。按每包 20 枚计算，需要向上取整为 30 包，加上另外两项共 50 包。已有 12 包，还需补 38 包。</p>
    <h3>3　调整阵容</h3>
    <p>编辑三支队伍与队长，检查攻血排名。「试换宝石」先减旧值，再加新值。结果只做比较，换装后请回到英雄档案核对实际面板。</p>
    <h3>4　带走自己的数据</h3>
    <p>通过「备份与恢复」导出 JSON 后，再更换浏览器、解压目录或版本。导入会整体替换当前档案。公开分享时只发送原始下载包，保管好个人备份、预算表和截图。</p>
    <div class="actions">${btn("备份与恢复","backup","","primary","save")}${isDemo?btn("退出演示","exit","","soft","back"):storageOK?btn("体验演示","demo","","soft","play"):""}</div></div>`);
}
actions.go=key=>{
  if(!MT.own(pages,key))return;
  if(editor.open)editor.close();
  route=key;render();window.scrollTo(0,0);$("#page").focus({preventScroll:true});
  $("#rail [aria-current]").scrollIntoView({block:"nearest",inline:"nearest"});
};
actions.help=help;
document.addEventListener("click",e=>{
  const button=e.target.closest("[data-act]");if(!button)return;
  const {act,key}=button.dataset;
  try{
    if(["demo","exit"].includes(act)&&editor.open)editor.close();
    if(MT.own(actions,act))actions[act](key??"");
  }catch(error){problem(error);}
});
document.addEventListener("change",e=>{
  const k=e.target.dataset.change;
  if(k&&MT.own(changes,k))try{changes[k](e.target);}catch(error){problem(error);}
});
document.addEventListener("input",e=>{
  const k=e.target.dataset.input;if(!k)return;
  if(MT.own(inputs,k)){inputs[k](e.target);return;}
  if(!MT.own(filters,k))return;
  filters[k]=e.target.value;
  if(e.isComposing)return;
  const pos=e.target.selectionStart;
  render();
  const next=$(`[data-input="${k}"]`);next.focus({preventScroll:true});next.setSelectionRange(pos,pos);
});
document.addEventListener("compositionend",e=>{
  if(e.target.matches(".search"))e.target.dispatchEvent(new Event("input",{bubbles:true}));
});
loadMine();shell();render();
