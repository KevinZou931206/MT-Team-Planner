"use strict";
const qualityList=()=>unique([...MT.stages,...MT.rules(db).flatMap(r=>[r.from,r.to]),...db.heroes.flatMap(h=>Object.values(h.gear).map(g=>g.stage))]);
const pairsText=o=>Object.entries(o).map(([k,v])=>k+"="+v).join("\n");
function readPairs(text){
  const items=Object.create(null);
  for(const row of text.split(/\n/)){
    const line=row.trim();if(!line)continue;
    const [name,amount,...extra]=line.split(/[=＝]/).map(v=>v.trim());
    MT.check(MT.validName(name)&&/^\d+$/.test(amount)&&!extra.length,"每行填“材料名=正整数”，如“神器晶体=500”。");
    MT.check(!MT.own(items,name),"同一张表里请勿重复填写 "+name+"。");
    items[name]=numberOf(amount,1);
  }
  return items;
}
const tabs=(list,selected,act)=>`<div class="tabs">${list.map(([id,s])=>`<button type="button" data-act="${act}" data-key="${html(id)}" aria-pressed="${id===selected}">${html(s)}</button>`).join("")}</div>`;
const ruleLabel=r=>r.from+" → "+r.to+(r.variant?" · "+r.variant:"");
function stockPage(){
  const top=bar("背包与配方","库存请按背包实数填写。空白表示待核，已确认没有的物品填 0。",btn("批量改库存","stockMany","","primary","edit"))+
    tabs([["materials","材料与礼包"],["recipes","进化配方"],["boxes","礼包规格"]],section,"stockTab");
  if(section==="recipes"){
    const rows=MT.rules(db).map(r=>{
      const c=db.recipes.some(x=>x.id===r.id);
      return [html(r.slot),html(ruleLabel(r)),html(r.hero?labelFor(heroBy(r.hero)):"通用"),money(r.items),tag(c?"自定义":"参考",c?"green":""),
        `<div class="actions">${btn("编辑","rule",r.id,"text")}${c?btn(r.id.startsWith("base-")?"还原":"移除","clearRule",r.id,"text red"):""}</div>`];
    });
    return top+panel("单步进化",caption("请按版本核对。当前英雄的专属配方优先于相同部位、起止品质和分支的通用配方。缺少中间步骤时不会自行推算。")+
      table(["部位","进化阶段","适用英雄","每件用量","来源","操作"],rows),btn("新增配方","rule","","primary","plus"));
  }
  if(section==="boxes"){
    return top+panel("单选礼包",caption("每次开包只能选一种材料。详情留空的材料沿用预览值，随机礼包不适用此算法。")+
      MT.boxes(db).map(p=>{
        const c=db.packs.some(x=>x.name===p.name);
        return `<div class="row-block"><div class="between"><h3>${html(p.name)} ${tag(c?"自定义":"参考")}</h3><div class="actions">
          ${btn("编辑","pack",p.name,"soft small","edit")}${c?btn(MTReference.packs.some(x=>x.name===p.name)?"还原":"移除","clearPack",p.name,"text red"):""}</div></div>
          <p>预览　${money(p.items)}</p>${p.low&&Object.keys(p.low).length?caption("详情　"+pairsText(p.low).replaceAll("\n","　")):""}</div>`;
      }).join(""),btn("新增礼包","pack","","primary","plus"));
  }
  const packs=MT.boxes(db).map(p=>p.name),known=MT.goods(db);
  const shown=known.filter(k=>hit(k,filters.inventory));
  const rows=shown.map(name=>{
    const n=MT.inventory(db,name),box=packs.includes(name);
    return [`<strong>${html(name)}</strong>`,tag(box?"自选包":"材料",box?"blue":""),n===null?tag("待核","amber"):num(n),
      btn("更新","stockOne",name,"text","edit")];
  });
  return top+panel("已核对 "+known.filter(k=>MT.inventory(db,k)!==null).length+" / "+known.length,
    (rows.length?table(["物品","类型","持有","操作"],rows):empty("没有匹配的物品。"))+
    `<div class="actions">${btn("添加其他物品","stockOne","","soft","plus")}</div>`,search("查找材料或礼包",filters.inventory,"inventory"));
}
function editStockOne(name){
  dialog("更新库存",formGrid(field("物品名 *","name",name,{required:true,list:"goods",attr:name?"readonly":""})+
    numberField("持有数量","qty",MT.inventory(db,name),{placeholder:"未知可留空"}))+
    dataList("goods",MT.goods(db))+caption("同名物品将覆盖旧值。清空数量可撤销核对。"),
    fd=>{
      const key=read(fd,"name");MT.check(MT.validName(key),"请填写有效物品名。");
      const n=valueOf(fd,"qty");
      MT.check(n!==null||MT.goods(db).includes(key),"新增物品请填写数量。");
      commit(d=>{if(n===null)delete d.stock[key];else d.stock[key]=n;});
    });
}
function editStockMany(){
  const list=MT.goods(db);
  dialog("批量核对背包",caption("未核对的保持空白，没有库存的填 0。这里只改持有数，不会消耗物品。")+
    formGrid(list.map((k,i)=>numberField(k,"n"+i,MT.inventory(db,k),{placeholder:"待核"})).join("")),
    fd=>commit(d=>list.forEach((k,i)=>{
      const n=valueOf(fd,"n"+i);if(n===null)delete d.stock[k];else d.stock[k]=n;
    })),"保存库存",true);
}
function editRule(id){
  const r=MT.rules(db).find(r=>r.id===id)||{hero:"",items:{}};
  const reference=id.startsWith("base-");
  dialog(id?"编辑进化配方":"添加进化配方",
    formGrid(choose("适用英雄","hero",[["","通用"],...heroOptions()],r.hero,reference?"disabled":"")+
      choose("装备部位","slot",MT.slots,r.slot,reference?"disabled":"")+
      field("起始品质 *","from",r.from,{required:true,list:"stages",attr:reference?"readonly":""})+
      field("目标品质 *","to",r.to,{required:true,list:"stages",attr:reference?"readonly":""})+
      field("分支或装备名","variant",r.variant,{wide:true,placeholder:"无分支留空",attr:reference?"readonly":""})+
      area("每件所需材料 *","items",pairsText(r.items),"每行一项，例如\n神器晶体=500\n星之海=500",4))+
    dataList("stages",qualityList())+caption("改动会重算现有目标。特殊卡片可另建一条专属配方。"),
    fd=>{
      const item={id:id||uid(),slot:reference?r.slot:read(fd,"slot"),hero:reference?"":read(fd,"hero"),
        from:read(fd,"from"),to:read(fd,"to"),variant:read(fd,"variant"),items:readPairs(read(fd,"items"))};
      MT.check(!MT.rules(db).some(x=>x.id!==id&&["hero","slot","from","to","variant"].every(k=>x[k]===item[k])),"相同路径已存在，请编辑原配方或增加分支名。");
      commit(d=>{d.recipes=d.recipes.filter(x=>x.id!==id);d.recipes.push(item);});
    },"保存配方");
}
function editPack(name){
  const pack=MT.boxes(db).find(p=>p.name===name)||{items:{},low:{}};
  dialog("编辑自选礼包",formGrid(field("礼包名 *","name",name,{wide:true,required:true,attr:name?"readonly":""})+
      area("选择预览 · 每行填 材料名=单包数量","items",pairsText(pack.items),"神器晶体=20\n星之海=20",4)+
      area("物品详情 · 仅填写与预览不同的材料","low",pairsText(pack.low),"神器晶体=10\n星之海=10",3))+
    caption("多种材料共用一份礼包库存。请勿录入随机掉落或同时发放多项的礼包。"),
    fd=>{
      const p={name:read(fd,"name"),items:readPairs(read(fd,"items")),low:readPairs(read(fd,"low"))};
      MT.check(name||!MT.boxes(db).some(t=>t.name===p.name),"礼包已存在，请编辑原记录。");
      commit(d=>{d.packs=d.packs.filter(x=>x.name!==name);d.packs.push(p);});
    },"保存规格");
}
Object.assign(actions,{
  stockTab:key=>{section=key;render();},stockOne:editStockOne,stockMany:editStockMany,rule:editRule,pack:editPack,
  clearRule:id=>confirmChange("撤销自定义配方","有内置配方时恢复参考单价。受影响且没有可用路径的目标需要重选。",
    ()=>commit(d=>{d.recipes=d.recipes.filter(x=>x.id!==id);}),"确认撤销"),
  clearPack:name=>confirmChange("撤销自定义礼包","有内置规格时恢复参考单价。背包数量保持原值。",
    ()=>commit(d=>{d.packs=d.packs.filter(x=>x.name!==name);delete d.priority[name];
      for(const k of Object.keys(d.sources))if(d.sources[k]===name)delete d.sources[k];}),"确认撤销")
});


function targetOptions(key){
  const select=editor.querySelector('[name="item"]');
  const [id,slot]=select.value.split("/"),h=heroBy(id);
  const paths=MT.paths(db,h,slot),g=h.gear[slot];
  const existing=db.plan.find(t=>t.hero===id&&t.slot===slot);
  const selectedKey=key||existing?.path.join("/");
  $("#path-list").innerHTML=paths.length?choose("目标品质与分支","path",
    paths.map(p=>[p.key,p.steps.map(x=>x.to+(x.variant?"（"+x.variant+"）":"")).join(" → ")]),selectedKey,'data-change="targetStep"')+
    `<div id="step-detail"></div>`:
    `<div class="tip">${html(g.stage)} 暂无可用路线。请先核实品质是否为满级，或前往背包补充配方。</div>`;
  editor.querySelector('[type="submit"]').disabled=!paths.length;
  if(!paths.length)return;
  const p=paths.find(p=>p.key===editor.querySelector('[name="path"]').value);
  $("#step-detail").innerHTML=p.steps.map((step,i)=>`<div class="row-block"><b>${i+1}. ${html(ruleLabel(step))}</b><p>${money(step.items)}</p></div>`).join("")+
    (p.steps.length>1?`<b>合计　${money(p.items)}</b>`:"")+
    caption(existing?"将替换这个部位之前的目标。":"加入后会与其他目标合并计算库存。");
}
function selectTarget(key){
  const items=db.heroes.flatMap(h=>MT.slots.filter(k=>h.gear[k]?.open).map(k=>[h.id+"/"+k,
    labelFor(h)+" · "+k+" · "+h.gear[k].name+"（"+h.gear[k].stage+"）"]));
  if(!items.length){
    dialog("添加升级目标",empty("没有已登记且可进化的装备。",btn("去录入装备","go","gear","primary","gear")));return;
  }
  dialog("设置目标品质",choose("选择英雄和装备","item",items,key,'data-change="targetItem"')+
    `<div id="path-list"></div><div class="tip">配方是通用参考价，实际开放条件以这张卡在游戏内的进化页为准。${btn("管理配方","recipes","","text")}</div>`,
    fd=>{
      const [id,slot]=read(fd,"item").split("/");
      const path=MT.paths(db,heroBy(id),slot).find(p=>p.key===read(fd,"path"));
      MT.check(path,"请先添加可用配方。");
      commit(d=>{
        d.plan=d.plan.filter(t=>t.hero!==id||t.slot!==slot);d.plan.push(path.item);
      },"已更新升级清单");
      if(route!=="budget")actions.go("budget");
    },"加入清单");
  targetOptions();
}
changes.targetItem=()=>targetOptions();
changes.targetStep=el=>targetOptions(el.value);
function budgetTiles(b){
  const partial=b.stale.length||b.unresolved.length||b.groups.some(p=>p.stock===null);
  return `<div class="tiles">${tile("升级目标",b.chosen.length,b.stale.length?"另有 "+b.stale.length+" 项失效":"按英雄部位去重","gear")}
    ${tile("材料种类",b.lines.length,b.lines.filter(r=>r.gap>0).length+" 种存在缺口","stock")}
    ${tile("需开自选包",b.unresolved.length||b.stale.length?"待核":num(b.wanted),"已分配背包内 "+num(b.used)+" 包","budget")}
    ${tile("还需补包",partial?"待核":num(b.extra),partial?"下方有未核对项":b.enough?"已有材料足够":b.extra?"按当前开包规格":"现有礼包足够","gem")}</div>`;
}
function planRows(b){
  return db.plan.map((t,i)=>{
    const p=b.chosen.find(r=>r.item.hero===t.hero&&r.item.slot===t.slot);
    return `<div class="between row-block"><div class="stretch">
      <strong>${html(labelFor(heroBy(t.hero)))} · ${html(t.slot)}　</strong>${p?tag([t.from,...p.steps.map(r=>r.to)].join(" → "),"green"):tag("路径失效，请重选","amber")}
      ${small(t.name+(t.variant?" · "+t.variant:""))}${p?`<p>${money(p.items)}</p>`:""}</div>
      <div class="actions">${btn("调整","target",t.hero+"/"+t.slot,"text","edit")}${btn("移除","unset",i,"text red")}</div></div>`;
  }).join("");
}
function compareNext(){
  const opts=[];
  let locked=0,missing=0;
  for(const h of db.heroes){
    for(const [slot,g] of Object.entries(h.gear)){
      if(!g.open){locked++;continue;}
      const paths=MT.paths(db,h,slot).filter(p=>p.steps.length===1);
      if(!paths.length)missing++;
      for(const p of paths){
        const b=MT.budget(db,[p.item]);
        const state=b.enough?"材料已齐":b.extra===null?"待核或需另筹":b.extra?"另缺 "+num(b.extra)+" 包":"现有包够用";
        const desc=html(labelFor(h))+" · "+html(slot)+small(g.name);
        const gap=b.lines.filter(l=>l.gap!==0).map(l=>html(l.name)+" "+qty(l.gap)).join("<br>")||"已齐";
        opts.push({rank:b.enough?-1:(b.extra??Infinity),row:[desc,html(ruleLabel(p.steps[0])),gap,
          tag(state,b.extra===0?"green":"amber"),btn("设置目标","target",h.id+"/"+slot,"text","go")]});
      }
    }
  }
  const rows=opts.sort((a,b)=>a.rank-b.rank).map(t=>t.row);
  dialog("比较下一阶",caption("各行都单独使用完整背包，不预扣现有清单。一次升级多件时请把目标放到同一清单重新计算。")+
    caption("不可进化 "+locked+" 件，当前没有单步配方 "+missing+" 件。")+
    (rows.length?table(["英雄与部位","下一阶","原材料缺口","单件结论","操作"],rows):empty("暂时没有可比的装备，请检查装备和配方。")),null,"",true);
}
actions.compare=compareNext;
actions.clearPlan=()=>confirmChange("清空升级清单","仅移除这套目标。背包、装备和配方保持原值。",()=>commit(d=>{d.plan=[];}),"清空目标");
function budgetPage(){
  const b=MT.budget(db);
  const top=bar("升级预算","同名材料合并后扣库存。每种材料单独向上取整，共用礼包只分配一次。",btn("比较下一阶","compare","","soft","budget")+btn("添加目标","target","","primary","plus"))+
    (db.plan.length?budgetTiles(b):"")+
    panel("升级清单",db.plan.length?planRows(b):empty("为已登记的装备选一个目标品质，即可看到材料和礼包的缺口。",btn("选择装备","target","","primary","gear")),
      `<div class="actions">${db.plan.length?btn("清空清单","clearPlan","","text red"):""}${btn("管理配方","recipes","","soft small","stock")}</div>`);
  if(!db.plan.length)return top;
  const warning=b.stale.length?`<div class="alert">存在失效目标，已从下方用量中排除。请先重选或移除。</div>`:"";
  if(!b.lines.length)return top+warning;
  const rows=b.lines.map(r=>[
    `<b>${html(r.name)}</b>`+small(r.box||"没有匹配礼包"),
    num(r.need),btn(qty(r.have),"stockOne",r.name,"text","edit"),
    tag(qty(r.gap),r.gap===0?"green":"amber"),r.rate===null?"—":num(r.rate),
    r.want===null&&!r.box&&r.gap>0?"另筹":qty(r.want),num(r.used),qty(r.left)
  ]);
  const groups=b.groups.map(p=>`<div class="row-block">
    <div class="between"><h3>${html(p.name)}</h3>${btn("持有 "+qty(p.stock),"stockOne",p.name,"soft small","edit")}</div>
    <p>已知需求 ${num(p.total)} 包　分配 ${num(p.used)} 包　另缺 ${qty(p.extra)} 包</p>
    ${p.reserved?caption("配方直接消耗 "+p.reserved+" 包，已先预留。"):""}
    <div class="chips">${p.rows.map(row=>tag(row.name+" × "+num(row.used),"green")).join("")}</div>
    ${p.rows.length>1?choose("优先分给","priority",p.rows.map(r=>r.name),db.priority[p.name]||p.rows[0].name,
      `data-change="priority" data-name="${html(p.name)}"`):""}</div>`).join("");
  const sources=b.lines.filter(r=>r.options.length>1).map(r=>choose(r.name+" 的来源","source",r.options,r.box,`data-change="source" data-name="${html(r.name)}"`)).join("");
  return top+warning+
    panel("材料明细",tabs([["preview","选择预览"],["text","物品详情"]],db.prices,"prices")+
      caption("点击库存数字快速核对。需开按缺口计算，已分配只用现有礼包。开后缺口指用完已分配的包后仍缺的材料。")+
      (sources?formGrid(sources)+caption("一种材料只选一个礼包来源，可手动比较方案。"):"")+
      table(["材料与来源","需求","库存","缺口","每包","需开","已分配","开后缺口"],rows)+
      (b.unresolved.length?`<div class="tip">${html(b.unresolved.map(r=>r.name+"（"+(r.have===null?"待核库存":"缺少来源")+"）").join("、"))} 未计入完整开包需求。</div>`:""),
      `<div class="actions">${btn("更新背包","stockMany","","soft small","stock")}${btn("导出清单","csv","","soft small","down")}</div>`)+
    panel("礼包分配",groups||empty(b.enough?"当前材料已齐，无需开包。":"尚无可分配的礼包。"),btn("礼包规格","packList","","soft small"));
}
function exportBudget(){
  const b=MT.budget(db);
  MT.check(!b.stale.length,"请先移除失效目标或调整配方。");
  const clean=v=>{
    const s=String(v??"待核");
    return '"'+(/^\s*[+=@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
  };
  const rows=[["材料","需求","库存","缺口","礼包","规格口径","单包数量","需开","已分配","开后缺口"],
    ...b.lines.map(r=>[r.name,r.need,r.have,r.gap,r.box||"无",db.prices==="text"?"物品详情":"选择预览",r.rate,r.want,r.used,r.left]),
    [],["礼包","持有","直接预留","已知需求","已分配","还需补包"],...b.groups.map(p=>[p.name,p.stock,p.reserved,p.total,p.used,p.extra])];
  download("\uFEFF"+rows.map(row=>row.map(clean).join(",")).join("\r\n"),"text/csv;charset=utf-8","MT-budget-"+day()+".csv");
}
Object.assign(actions,{target:selectTarget,csv:exportBudget,
  recipes:()=>{section="recipes";actions.go("stock");},packList:()=>{section="boxes";actions.go("stock");},
  prices:v=>commit(d=>{d.prices=v;}),unset:i=>commit(d=>d.plan.splice(Number(i),1),"已移除目标")
});
changes.source=el=>commit(d=>{d.sources[el.dataset.name]=el.value;});
changes.priority=el=>commit(d=>{d.priority[el.dataset.name]=el.value;});
