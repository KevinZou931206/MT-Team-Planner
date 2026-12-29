"use strict";
const MT = (function (ref) {
  const {slots,stages,gems,guide}=ref;
  const format="mt-team-planner/1";
  const extraStats=["物理防御","法术防御","暴击","韧性","暴击伤害","命中","闪避","物伤加成","法伤加成","治疗加成",
    "物理抗性","法术抗性","受疗效果","物理穿透","法术穿透","免伤","领导力","元素增伤","元素减伤"];
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const map=o=>o!==null && typeof o==="object" && !Array.isArray(o);
  const validName=n=>typeof n==="string" && n.trim()===n && n.length>0 &&
    n.length<=60 && !/[\u0000-\u001f=]/.test(n) && !["__proto__","constructor","prototype"].includes(n);
  const count=(n,min=0)=>Number.isSafeInteger(n) && n>=min && n<=1e9;
  const text=(s,len=2000)=>typeof s==="string" && s.length<=len && !s.includes("\0");
  function check(ok,msg="这份记录的格式不正确，请使用本工具导出的备份。") {
    if(!ok) throw new Error(msg);
  }
  function fields(row,keys) {
    check(map(row));
    const props=keys.split(" ");
    check(Object.keys(row).length===props.length && props.every(k=>own(row,k)));
  }
  function list(a,max=500) { check(Array.isArray(a) && a.length<=max); }
  function pairs(o,allowUnknown=false,allowEmpty=false) {
    check(map(o));
    const values=Object.entries(o);
    check(values.length<=1000 && (allowEmpty||values.length>0),"至少填一项材料和对应数量。");
    for(const [k,v] of values) {
      check(validName(k),"请核对材料名称。");
      check(allowUnknown && v===null || count(v,allowUnknown?0:1),"材料库存应为非负整数，每份用量需为正整数。");
    }
  }
  const fresh=()=>({
    format,heroes:[],stock:{},recipes:[],packs:[],plan:[],prices:"preview",priority:{},sources:{},
    teams:[1,2,3].map(i=>({name:"队伍 "+i,ids:Array(5).fill(""),leader:"",notes:""})),
    battles:[],boss:Array.from({length:7},()=>({team:"",pet:"",runes:"",notes:"",score:null}))
  });
  const blankHero=(id,name="")=>({
    id,name,alias:"",grade:"",level:null,hp:null,atk:null,power:null,role:"",notes:"",
    basic:"",active:"",passive:"",leader:"",talents:[],stats:{},gear:{},pet:null
  });
  const states=["已生效","未学习","需装备","预览","待核"];
  function validate(data) {
    fields(data,"format heroes stock recipes packs plan prices priority sources teams battles boss");
    check(data.format===format && ["preview","text"].includes(data.prices));
    list(data.heroes);
    const ids=new Set();
    for(const hero of data.heroes) {
      fields(hero,Object.keys(blankHero("")).join(" "));
      check(/^[a-zA-Z][a-zA-Z0-9-]{0,47}$/.test(hero.id)&&typeof hero.id==="string"&&!ids.has(hero.id));
      ids.add(hero.id);
      check(validName(hero.name),"请填写英雄名。");
      for(const key of ["level","hp","atk","power"])check(hero[key]===null||count(hero[key],1),"等级、生命、攻击和战力应为正整数，未知可留空。");
      for(const key of ["role","alias","grade"])check(text(hero[key],60));
      for(const key of ["basic","active","passive","leader","notes"])check(text(hero[key]));
      list(hero.talents,120);
      for(const t of hero.talents) {
        fields(t,"name state effect");
        check(validName(t.name)&&states.includes(t.state)&&text(t.effect,1000),"请填写天赋名称并选择状态。");
      }
      check(map(hero.stats)&&Object.entries(hero.stats).every(([k,v])=>extraStats.includes(k)&&text(v,40)),"请核对详细属性。");
      check(map(hero.gear));
      for(const [slot,g] of Object.entries(hero.gear)) {
        check(slots.includes(slot));
        fields(g,"name stage level required stats notes stones open");
        check((g.required===null||count(g.required,1))&&text(g.stats),"请核对需求等级与装备属性。");
        check(validName(g.name)&&validName(g.stage)&&text(g.notes)&&typeof g.open==="boolean","需要填写装备名与当前品质。");
        check(g.level===null||count(g.level,1),"装备等级需为正整数。");
        list(g.stones,3);
        for(const s of g.stones) {
          fields(s,"state type level value");
          check(["已镶嵌","空孔","未解锁"].includes(s.state));
          check(text(s.type,30)&&(s.level===null||count(s.level,1))&&(s.value===null||count(s.value)));
          if(s.state==="已镶嵌")check(validName(s.type)&&count(s.level,1),"请填写宝石类型及等级。");
        }
      }
      const p=hero.pet;
      if(p!==null) {
        fields(p,"name family level power stats skills mecha");
        check(validName(p.name)&&text(p.family,60)&&(p.level===null||count(p.level,1))&&(p.power===null||count(p.power)),"请核对宠物名称、等级和战力。");
        for(const k of ["stats","skills","mecha"])check(text(p[k]));
      }
    }
    pairs(data.stock,true,true);
    for(const m of [data.priority,data.sources]){
      check(map(m)&&Object.keys(m).length<=1000);
      for(const [k,v] of Object.entries(m))check(validName(k)&&validName(v));
    }
    list(data.recipes);
    const keys=new Set();
    for(const r of data.recipes) {
      fields(r,"id slot hero from to variant items");
      check(validName(r.id)&&/^[a-zA-Z0-9-]+$/.test(r.id)&&!keys.has(r.id));keys.add(r.id);
      check(slots.includes(r.slot)&&(r.hero===""||ids.has(r.hero)));
      check(validName(r.from)&&validName(r.to)&&r.from!==r.to&&text(r.variant,60),"补全配方的部位和不同的起止品质。");
      pairs(r.items);
    }
    list(data.packs,100);keys.clear();
    for(const p of data.packs) {
      fields(p,"name items low");check(validName(p.name)&&!keys.has(p.name),"礼包名为空或重复。");keys.add(p.name);
      pairs(p.items);pairs(p.low,false,true);
      check(!own(p.items,p.name)&&Object.keys(p.low).every(k=>own(p.items,k)),"请核对单选礼包的可选内容。");
    }
    list(data.plan,1000);keys.clear();
    for(const t of data.plan) {
      fields(t,"hero slot name from path target variant");
      const k=t.hero+"/"+t.slot;
      check(ids.has(t.hero)&&slots.includes(t.slot)&&!keys.has(k),"一个英雄部位只能选一个目标。");keys.add(k);
      check([t.name,t.from,t.target].every(validName)&&text(t.variant,60));
      list(t.path,10);check(t.path.length&&t.path.every(validName));
    }
    list(data.teams,3);check(data.teams.length===3);
    for(const team of data.teams){
      fields(team,"name ids leader notes");
      check(validName(team.name)&&text(team.notes));list(team.ids,5);
      const chosen=team.ids.filter(x=>x!=="");
      check(team.ids.length===5&&chosen.every(id=>ids.has(id))&&chosen.length===new Set(chosen).size,"同一队不能重复放入同一张卡。");
      check(team.leader===""||chosen.includes(team.leader),"请从本队中选择队长。");
    }
    list(data.battles,2000);
    for(const row of data.battles) {
      fields(row,"day rival team result damage heal notes");
      check(text(row.day,10)&&/^\d{4}-\d{2}-\d{2}$/.test(row.day)&&Number.isFinite(Date.parse(row.day))&&
        new Date(row.day).toISOString().slice(0,10)===row.day&&text(row.rival,60)&&text(row.team,180)&&["胜","负","平"].includes(row.result)&&text(row.notes));
      for(const key of ["damage","heal"])check(row[key]===null||(Number.isSafeInteger(row[key])&&row[key]>=0));
    }
    list(data.boss,7);check(data.boss.length===7);
    for(const row of data.boss){
      fields(row,"team pet runes notes score");
      for(const k of ["team","pet","runes","notes"])check(text(row[k]));
      check(row.score===null||(Number.isSafeInteger(row.score)&&row.score>=0));
    }
    return data;
  }
  const rules=data=>[...ref.rules.filter(r=>!data.recipes.some(x=>r.id===x.id)),...data.recipes];
  const boxes=data=>[...ref.packs.filter(p=>!data.packs.some(x=>p.name===x.name)),...data.packs];
  const inventory=(data,k)=>own(data.stock,k)?data.stock[k]:null;
  function goods(data) {
    return [...new Set([...boxes(data).map(p=>p.name),...rules(data).flatMap(r=>Object.keys(r.items)),
      ...boxes(data).flatMap(p=>Object.keys(p.items)),...Object.keys(data.stock)])];
  }
  function costs(steps){
    const result=Object.create(null);
    for(const step of steps)for(const [name,n] of Object.entries(step.items)){
      result[name]=(result[name]||0)+n;
      check(Number.isSafeInteger(result[name]),"总量过大。");
    }
    return result;
  }
  function paths(data,card,slot) {
    const gear=card.gear[slot];
    if(!gear?.open)return [];
    const all=rules(data).filter(x=>x.slot===slot&&(!x.hero||x.hero===card.id));
    const choices=all.filter(x=>x.hero||!all.some(z=>z.hero&&z.from===x.from&&z.to===x.to&&z.variant===x.variant));
    const result=[];
    function next(stage,steps,seen) {
      if(steps.length>=10||result.length>=100)return;
      for(const rule of choices) {
        if(rule.from!==stage||seen.has(rule.to))continue;
        const chain=steps.concat(rule);
        const item={hero:card.id,slot,name:gear.name,from:gear.stage,path:chain.map(r=>r.id),target:rule.to,variant:rule.variant};
        result.push({item,steps:chain,items:costs(chain),key:item.path.join("/")});
        next(rule.to,chain,new Set([...seen,rule.to]));
        if(result.length>=100)break;
      }
    }
    next(gear.stage,[],new Set([gear.stage]));
    return result;
  }
  function resolve(data,plan=data.plan) {
    const chosen=[],stale=[],taken=new Set();
    for(const q of plan) {
      const key=q.hero+"/"+q.slot;
      check(!taken.has(key),"同一卡片部位不能重复计费。");taken.add(key);
      const card=data.heroes.find(h=>h.id===q.hero);
      const found=card&&paths(data,card,q.slot).find(p=>p.key===q.path.join("/")&&
        p.item.name===q.name&&p.item.from===q.from&&p.item.target===q.target&&p.item.variant===q.variant);
      if(found)chosen.push(found);else stale.push(q);
    }
    return {chosen,stale,items:costs(chosen)};
  }
  // Aggregate materials first. A selectable box yields exactly one kind of material.
  function calc(data,needs) {
    const available=boxes(data).map(p=>({...p,stock:inventory(data,p.name),used:0,total:0,rows:[]}));
    const lines=[];
    for(const [name,need] of Object.entries(needs)){
      const have=inventory(data,name);
      const gap=have===null?null:Math.max(0,need-have);
      const possible=available.filter(p=>own(p.items,name));
      const box=possible.find(x=>x.name===data.sources[name])||possible[0];
      const rate=box?(data.prices==="text"&&own(box.low,name)?box.low[name]:box.items[name]):null;
      const want=gap===0?0:gap===null||!box?null:Math.ceil(gap/rate);
      const line={name,need,have,gap,rate,want,used:0,left:gap,box:box?.name||"",options:possible.map(t=>t.name)};
      lines.push(line);
      if(box&&gap!==0)box.rows.push(line);
    }
    const groups=available.filter(p=>p.rows.length);
    for(const p of groups){
      const first=data.priority[p.name];
      p.rows.sort((a,b)=>Number(b.name===first)-Number(a.name===first));
      // If a custom recipe also consumes boxes directly, reserve those first.
      p.reserved=needs[p.name]||0;
      let left=Math.max(0,(p.stock??0)-p.reserved);
      for(const line of p.rows){
        if(line.want===null)continue;
        p.total+=line.want;
        line.used=Math.min(line.want,left);
        left-=line.used;p.used+=line.used;
        line.left=Math.max(0,line.gap-line.used*line.rate);
      }
      p.extra=p.stock===null||p.rows.some(r=>r.want===null)?null:p.total-p.used;
    }
    const unresolved=lines.filter(r=>r.want===null);
    const wanted=groups.reduce((n,p)=>n+p.total,0);
    const used=groups.reduce((n,p)=>n+p.used,0);
    const extra=unresolved.length||groups.some(p=>p.extra===null)?null:wanted-used;
    const enough=lines.length>0&&lines.every(r=>r.gap===0);
    return {lines,groups,wanted,used,extra,unresolved,enough};
  }
  function budget(data,plan=data.plan) {
    const result=resolve(data,plan);
    return {...result,...calc(data,result.items)};
  }
  function summary(hero){
    const gear=Object.values(hero.gear), stones=gear.flatMap(g=>g.stones);
    return {worn:gear.length,used:stones.filter(s=>s.state==="已镶嵌").length,
      free:stones.filter(s=>s.state==="空孔").length,locked:stones.filter(s=>s.state==="未解锁").length};
  }
  function ranking(cards,key) {
    if(!cards.length||cards.some(h=>!Number.isSafeInteger(h[key])||h[key]<=0))return null;
    const list=[...cards].sort((a,b)=>b[key]-a[key]);
    return {list,leaders:list.filter(h=>h[key]===list[0][key]),gap:list[1]?list[0][key]-list[1][key]:null};
  }
  function above(protectedValue,other) {
    return Math.max(0,protectedValue-other+1);
  }
  function demo() {
    const data=fresh();
    const profiles=[
      ["晨星","守护",78000,6200,"云团"],["飞羽","输出",48000,11200,"海盐"],
      ["苍岩","战士",70600,10400,"小灯"],["露华","治疗",55800,7600,""],["逐风","辅助",52300,7350,"墨点"]
    ];
    data.heroes=profiles.map(([name,role,hp,atk,pet],i)=>{
      const h=blankHero("demo"+i,name);
      Object.assign(h,{role,hp,atk,level:80+i,power:[40700,39200,35400,31300,26900][i],grade:"演示",notes:"虚构示例，用于练习录入与比较。"});
      h.talents=[{name:"示例天赋",state:i===1?"需装备":"已生效",effect:"这里可记录触发条件与效果。"}];
      if(pet)h.pet={name:pet,family:i%2?"进攻":"守护",level:32+i,power:1150+i*40,stats:"",skills:"",mecha:""};
      const extra=(slot,stage,gem)=>{
        h.gear[slot]={name:"练习"+slot,stage,level:50+i,required:null,stats:"",notes:"",open:true,
          stones:gem?[{state:"已镶嵌",type:gem,level:1,value:gems[gem][1]},
          {state:i===2?"未解锁":"空孔",type:"",level:null,value:null}]:[]};
      };
      extra("武器",i===0?"神器":"金色",i%2?"攻击":"生命");
      if(i!==4)extra("护肩",i===2?"魔改":"金色",null);
      if(i<3)extra("戒指",i===0?"神器":"金色",null);
      if(i===0)extra("头盔","魔改","生命");
      return h;
    });
    data.teams[0].ids=data.heroes.map(h=>h.id);data.teams[0].leader=data.heroes[0].id;
    data.stock={神器晶体:410,星之海:375,时光残骸:250,神器进化材料自选包:12,古战场自选礼盒:7,元能材料自选包:0,
      远古魂石:465,远古残盾:290,元能精华:95,元能空气:500,元能之水:350,外域金精:520,外域血精:180};
    data.plan=["武器","戒指"].map(k=>paths(data,data.heroes[0],k)[0].item);
    return validate(data);
  }
  return {format,slots,stages,states,guide,gems,extraStats,validName,own,check,fresh,blankHero,validate,rules,boxes,
    inventory,goods,paths,costs,resolve,calc,budget,ranking,above,summary,demo};
})(typeof module!=="undefined"?require("./reference.js"):MTReference);
if(typeof module!=="undefined")module.exports=MT;
