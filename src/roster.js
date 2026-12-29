"use strict";
function heroesPage(){
  const rows=db.heroes.filter(h=>hit(h,filters.heroes)).map(h=>{
    const s=MT.summary(h);
    return [`<div class="person">${ident(h.name,db.heroes.indexOf(h))}<div><strong>${html(labelFor(h))}</strong>${small([h.grade,h.role,h.level?"Lv."+h.level:""].filter(Boolean).join(" · ")||"未分类")}</div></div>`,
      num(h.hp),num(h.atk),num(h.power),s.worn+"/6",html(h.pet?.name||"—"),
      `<div class="actions">${btn("详情","detail",h.id,"primary small")}${btn("编辑","heroEdit",h.id,"soft small")}</div>`];
  });
  return bar("英雄档案","记录面板值与技能条件。重名英雄可用别名区分。",btn("添加英雄","heroEdit","","primary","plus"))+
    panel(`英雄列表 · ${rows.length}`,rows.length?table(["英雄","生命","攻击","战力","装备","宠物","操作"],rows):
      empty(db.heroes.length?"找不到对应的英雄。":"先添加一位英雄，再补充装备、天赋和宠物。",db.heroes.length?"":btn("添加英雄","heroEdit","","soft","plus")),
    search("搜索名字、技能或装备",filters.heroes,"heroes"));
}
function editHero(id){
  const h=heroBy(id)||MT.blankHero(uid());
  const skills=[["basic","普通技能"],["active","主动技能"],["passive","被动技能"],["leader","队长技能"]];
  dialog(id?"编辑英雄":"添加英雄",
    formGrid(field("英雄名称 *","name",h.name,{required:true,placeholder:"游戏内名称"})+field("别名","alias",h.alias,{placeholder:"如：二队副坦"})+
    field("职业或定位","role",h.role)+field("品质","grade",h.grade)+
    [["等级","level"],["战力","power"],["生命","hp"],["攻击","atk"]].map(([t,k])=>numberField(t,k,h[k],{min:1,placeholder:"待核可留空"})).join(""))+
    `<details ${id?"open":""}><summary>技能与备注</summary>${formGrid(skills.map(([k,t])=>area(t,k,h[k],"记录选人条件、触发时机和持续回合")).join("")+area("培养备注","notes",h.notes))}</details>`,
    fd=>{
      const next=clone(db),record=next.heroes.find(c=>c.id===id)||clone(h);
      for(const k of ["name","alias","grade","role","notes",...skills.map(x=>x[0])])record[k]=read(fd,k);
      for(const k of ["level","hp","atk","power"])record[k]=valueOf(fd,k,1);
      if(!id)next.heroes.push(record);
      saveData(next,"英雄已保存");
      if(!id)actions.detail(h.id);
    },id?"保存":"保存并补充装备",true);
}
function dropHero(id){
  const h=heroBy(id);
  confirmChange("删除 "+labelFor(h),"会同时删除这张卡的装备、配宠、专属配方、升级目标及所在阵容的位置。战报与首领笔记保留原文。",()=>{
    commit(next=>{
      next.heroes=next.heroes.filter(x=>x.id!==id);
      for(const t of next.teams){
        t.ids=t.ids.map(x=>x===id?"":x);
        if(t.leader===id)t.leader="";
      }
      next.plan=next.plan.filter(t=>t.hero!==id);
      next.recipes=next.recipes.filter(t=>t.hero!==id);
    },"已删除英雄");
    actions.go("hero");
  });
}
function editTalent(key){
  const [id,i]=key.split("/"),h=heroBy(id),t=h.talents[i]||{name:"",effect:"",state:"待核"};
  dialog("天赋记录 · "+labelFor(h),formGrid(field("天赋名 *","name",t.name,{required:true})+
    choose("当前状态","state",MT.states,t.state)+area("效果与生效条件","effect",t.effect,"注明装备或其他前置条件",4)),
    fd=>commit(d=>{
      const list=d.heroes.find(x=>x.id===id).talents;
      list[i??list.length]={name:read(fd,"name"),state:read(fd,"state"),effect:read(fd,"effect")};
    }));
  editor.querySelector("textarea").maxLength=1000;
}
function editPet(id){
  const h=heroBy(id),p=h.pet||{};
  dialog("搭配宠物 · "+labelFor(h),formGrid(field("名称 *","name",p.name,{required:true})+
    field("类型","family",p.family)+numberField("等级","level",p.level,{min:1})+numberField("战力","power",p.power)+
    area("属性","stats",p.stats)+area("技能与触发机制","skills",p.skills)+area("机甲与搭配说明","mecha",p.mecha)),
    fd=>commit(d=>{
      d.heroes.find(x=>x.id===id).pet={name:read(fd,"name"),family:read(fd,"family"),level:valueOf(fd,"level",1),
        power:valueOf(fd,"power"),stats:read(fd,"stats"),skills:read(fd,"skills"),mecha:read(fd,"mecha")};
    }));
}
const notesList=pairs=>pairs.filter(x=>x[1]).map(([name,value])=>`<div class="note"><b>${html(name)}</b><p>${html(value)}</p></div>`).join("");
function statPanel(h){
  const items=[["生命",num(h.hp)],["攻击",num(h.atk)],...Object.entries(h.stats)];
  return panel("面板属性 · "+(Object.keys(h.stats).length+Number(!!h.hp)+Number(!!h.atk))+"/21",
    `<div class="attributes">${items.map(([k,v])=>`<div>${small(k)}<b>${html(v)}</b></div>`).join("")}</div>`,
    btn("编辑属性","stats",h.id,"soft small","edit"));
}
actions.stats=id=>{
  const h=heroBy(id);
  dialog("面板属性 · "+labelFor(h),caption("生命、攻击填正整数。其他项目可以保留游戏里的百分号、正负号和小数。")+
    formGrid(numberField("生命","hp",h.hp,{min:1})+numberField("攻击","atk",h.atk,{min:1})+
      MT.extraStats.map((k,i)=>field(k,"stat"+i,h.stats[k],{limit:40})).join("")),
    fd=>commit(d=>{
      const card=d.heroes.find(x=>x.id===id);
      card.hp=valueOf(fd,"hp",1);card.atk=valueOf(fd,"atk",1);
      card.stats=Object.fromEntries(MT.extraStats.map((k,i)=>[k,read(fd,"stat"+i)]).filter(x=>x[1]));
    }),"保存属性",true);
};
function profile(h){
  const t=h.talents.map((v,i)=>`<div class="talent"><div><strong>${html(v.name)}</strong> ${tag(v.state,v.state==="已生效"?"green":"")}</div>
      <div class="actions">${btn("编辑","talent",h.id+"/"+i,"text")}${btn("移除","talentDrop",h.id+"/"+i,"text red")}</div>
      ${v.effect?`<p>${html(v.effect)}</p>`:""}</div>`).join("");
  const p=h.pet,pet=p?`<div class="person">${ident(p.name,5)}<div><strong>${html(p.name)}</strong>
    ${small([p.family,p.level?"Lv."+p.level:"","战力 "+num(p.power)].filter(Boolean).join(" · "))}</div></div>`+
    notesList([["属性",p.stats],["技能",p.skills],["机甲",p.mecha]])+btn("移除宠物","petDrop",h.id,"text red"):empty("还没有记录配宠。");
  return `<div class="split">${panel("搭配宠物",pet,btn(p?"编辑":"添加宠物","pet",h.id,"soft small","pet"))}
    ${panel("天赋 · "+h.talents.length,t||empty("可区分已生效、需装备和预览天赋。"),btn("添加天赋","talent",h.id,"soft small","plus"))}</div>`+
    statPanel(h)+panel("技能与备注",notesList([["普通技能",h.basic],["主动技能",h.active],["被动技能",h.passive],["队长技能",h.leader],["培养备注",h.notes]])||empty("通过编辑英雄补充技能说明。"),btn("编辑英雄","heroEdit",h.id,"soft small","edit"))+
    `<div class="end">${btn("删除这位英雄","heroDrop",h.id,"text red")}</div>`;
}
const stoneTitle=s=>s.state!=="已镶嵌"?s.state:`${s.type} Lv.${s.level}${s.value!=null?" +"+num(s.value):""}`;
function gearCard(h,slot){
  const g=h.gear[slot],id=h.id+"/"+slot;
  if(!g)return `<article class="gear-card vacant">${tag(slot)}${btn("录入"+slot,"equipment",id,"text","plus")}</article>`;
  return `<article class="gear-card"><div class="between">${tag(slot)}${btn("编辑","equipment",id,"text","edit")}</div>
    <h3>${html(g.name)}</h3>${small([g.stage,g.level?"Lv."+g.level:"",g.required?"需求 "+g.required+" 级":"",g.open?"":"不可进化"].filter(Boolean).join(" · "))}
    <div class="stones">${g.stones.map(s=>tag(stoneTitle(s),s.state==="已镶嵌"?"green":"")).join("")||small("未记录宝石孔")}</div>
    ${g.stats?`<p class="muted">${html(g.stats)}</p>`:""}${g.notes?`<p class="muted">${html(g.notes)}</p>`:""}<div class="between">${g.open?btn("升级试算","target",id,"text","budget"):small("进化入口关闭")}
      ${btn("移除","gearDrop",id,"text red")}</div></article>`;
}
function gearPage(){
  const h=selected();
  if(!h)return bar("装备与配宠","每位英雄可登记六件装备、各孔位宝石和一只宠物。")+panel("开始记录",empty("请先建立英雄档案。",btn("添加英雄","heroEdit","","primary","plus")));
  const s=MT.summary(h);
  return bar("装备与配宠","修改装备后请按游戏面板复核生命与攻击，避免重复叠加。",choose("切换英雄","card",heroOptions(),h.id,'data-change="hero"'))+
    `<div class="profile"><div class="person">${ident(h.name,db.heroes.indexOf(h))}<div><h2>${html(labelFor(h))}</h2>${small([h.role,h.grade,h.level?"Lv."+h.level:""].filter(Boolean).join(" · ")||"未分类")}</div></div>
    ${[["生命",h.hp],["攻击",h.atk],["战力",h.power]].map(([label,v])=>`<div>${small(label)}<b>${num(v)}</b></div>`).join("")}
    ${btn("编辑英雄","heroEdit",h.id,"soft small","edit")}</div>`+
    panel("装备 · "+s.worn+"/6",`<div class="gear-grid">${MT.slots.map(slot=>gearCard(h,slot)).join("")}</div>`,small(`已镶嵌 ${s.used}　空孔 ${s.free}　未解锁 ${s.locked}`))+
    profile(h);
}

function editGear(key){
  const [id,slot]=key.split("/"),h=heroBy(id);
  const g=h.gear[slot]||{name:"",stage:"",open:true,stones:[]};
  const stones=Array.from({length:3},(_,i)=>{
    const s=g.stones[i]||{state:"未记录"};
    return `<div class="socket" data-slot="${i}">${choose("孔位 "+(i+1),"state"+i,["未记录","空孔","未解锁","已镶嵌"],s.state,'data-change="stone"')}
      ${field("类型","type"+i,s.type,{list:"gemtypes",limit:30,placeholder:"生命或攻击",attr:'data-input="stone"'})}
      ${numberField("等级","level"+i,s.level,{min:1,attr:'data-input="stone"'})}
      ${numberField("加成","value"+i,s.value,{placeholder:"待核"})}</div>`;
  }).join("");
  const planned=db.plan.some(t=>t.hero===id&&t.slot===slot);
  dialog(labelFor(h)+" · "+slot,
    formGrid(field("装备名 *","name",g.name,{required:true,placeholder:"填写具体装备名"})+
      field("当前品质 *","stage",g.stage,{list:"stages",required:true,placeholder:"如：金色、神器"})+
      numberField("装备等级","level",g.level,{min:1})+
      choose("进化入口","open",[["1","可试算，需核对条件"],["0","不可进化"]],g.open?"1":"0")+numberField("需求等级","required",g.required,{min:1})+area("装备属性","stats",g.stats,"按面板记录属性和单位")+area("装备备注","notes",g.notes))+
    dataList("stages",qualityList())+dataList("gemtypes",Object.keys(MT.gems))+
    `<h3>记录宝石</h3>${caption("从第一个孔依次录入。加成留空时按已知参考值保存，未知等级留待核对。")}${stones}`+
    (planned?`<div class="tip">已加入升级清单。改名、变更品质或关闭进化将移除这一目标。</div>`:""),
    fd=>{
      const item={name:read(fd,"name"),stage:read(fd,"stage"),level:valueOf(fd,"level",1),
        required:valueOf(fd,"required",1),stats:read(fd,"stats"),notes:read(fd,"notes"),open:read(fd,"open")==="1",stones:[]};
      for(let i=0;i<3;i++){
        const state=read(fd,"state"+i);
        if(state==="未记录")continue;
        MT.check(item.stones.length===i,"请按孔位顺序记录，前面的孔可以设为空孔。");
        const s={state,type:"",level:null,value:null};
        if(state==="已镶嵌"){
          s.type=read(fd,"type"+i);s.level=valueOf(fd,"level"+i,1);
          s.value=valueOf(fd,"value"+i)??gemValue(s.type,s.level);
        }
        item.stones.push(s);
      }
      commit(d=>{
        d.heroes.find(x=>x.id===id).gear[slot]=item;
        if(item.name!==g.name||item.stage!==g.stage||!item.open)d.plan=d.plan.filter(t=>t.hero!==id||t.slot!==slot);
      });
    },"保存装备",true);
  $$(".socket select").forEach(el=>refreshStone(el,false));
}
const gemValue=(type,lv)=>MT.own(MT.gems,type)?MT.gems[type][lv]??null:null;
function refreshStone(el,changed=true){
  const box=el.closest(".socket"),[type,level,value]=[...box.querySelectorAll("input")];
  const active=box.querySelector("select").value==="已镶嵌";
  for(const t of [type,level,value])t.disabled=!active;
  type.required=level.required=active;
  if(changed&&el.tagName==="INPUT")value.value="";
  const v=gemValue(type.value.trim(),Number(level.value));
  value.placeholder=v===null?"待核":"默认 "+v;
}
Object.assign(actions,{heroEdit:editHero,heroDrop:dropHero,talent:editTalent,pet:editPet,equipment:editGear,
  detail:id=>{cardId=id;actions.go("gear");},
  gearDrop:key=>{
    const [id,slot]=key.split("/");
    confirmChange("移除"+slot,"这件装备的宝石记录与升级目标也将移除。",()=>commit(d=>{
      delete d.heroes.find(h=>h.id===id).gear[slot];d.plan=d.plan.filter(t=>t.hero!==id||t.slot!==slot);
    }));
  },
  petDrop:id=>confirmChange("移除宠物","将清除该英雄的宠物信息。",()=>commit(d=>{d.heroes.find(h=>h.id===id).pet=null;})),
  talentDrop:key=>{
    const [id,i]=key.split("/");
    confirmChange("移除天赋","将删除该条天赋记录。",()=>commit(d=>{d.heroes.find(h=>h.id===id).talents.splice(Number(i),1);}));
  }
});
changes.hero=el=>{cardId=el.value;render();};
changes.stone=inputs.stone=refreshStone;
