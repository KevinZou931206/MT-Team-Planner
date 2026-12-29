// Prices are editable references. They describe one transition, not eligibility.
"use strict";
const MTReference = (() => {
  const slots = ["武器", "头盔", "胸甲", "护肩", "披风", "戒指"];
  const stages = ["91级装备","91级进化","95级装备","金色","魔改","神器","神器+1","神器+2","神器+3","神器Max","彩色"];
  const rules = [];
  const add = (slot,from,to,items,variant="") => {
    rules.push({id:"base-"+rules.length, hero:"", slot, from, to, variant, items});
  };
  for (const [slot,metal,part] of [["武器","外域金精","星之海"],["戒指","外域血精","时光残骸"]]) {
    add(slot,"金色","神器",{[metal]:500});
    add(slot,"神器","神器+1",{神器晶体:500,[part]:500});
    add(slot,"神器+2","神器+3",{神器晶体:500,[part]:500});
    const item = slot==="武器" ? "源质晶石" : "混沌宝珠";
    add(slot,"91级装备","95级装备",{[item]:100});
    add(slot,"91级装备","91级进化",{[item]:100});
  }
  for (const [slot,relic,element] of [
    ["头盔","远古残盾","元能之水"],["胸甲","远古金石","元能之土"],
    ["护肩","远古魂石","元能空气"],["披风","远古符箓","元能之火"]
  ]) {
    add(slot,"金色","魔改",{[relic]:480});
    add(slot,"魔改","彩色",{元能精华:120,[element]:580});
    add(slot,"91级装备","95级装备",{泰坦之力:50},slot==="披风"?"昆莱禅意":"");
  }
  add("披风","91级装备","95级装备",{泰坦之力:80},"锦绣祥云");
  const fill = (s,n) => Object.fromEntries(s.split(" ").map(k=>[k,n]));
  const ancient = "外域金精 外域血精 远古残盾 远古金石 远古魂石 远古符箓";
  const elements = "元能精华 元能之水 元能之土 元能空气 元能之火 元能生命 元能魂魄";
  const artifact = "神器晶体 星之海 时光残骸";
  const packs = [
    {name:"古战场自选礼盒",items:fill(ancient,10),low:{}},
    {name:"元能材料自选包",items:fill(elements,20),low:fill(elements,10)},
    {name:"神器进化材料自选包",items:fill(artifact,20),low:fill(artifact,10)}
  ];
  const gems = {生命:{1:780,2:1560,3:3120,4:6240,5:9360,6:14040},攻击:{1:150,2:300,5:1800}};
  const guide = [
    ["麦迪文","针对最高攻击","开局变羊依赖相应的神器效果。检查对方是否已激活，再决定是否让副输出排在主输出前面。"],
    ["雷克萨","双目标控制","攻击最高和生命最高来自不同的控制条件。两项最高都在同一张卡时，先用回放确认控制落点。"],
    ["乌瑟尔","保护高攻击队友","保护祝福按攻击选人，额外目标取决于相应装备效果。免疫伤害也可能被控制，别只看总战力。"],
    ["图拉扬","分担伤害","关注保护关系、承伤对象与生命排序。需要保住施法者时，先确认敌方控制看当前生命还是最大生命。"],
    ["幽暗游侠","保护开局输出","遇到优先控制最高攻击的队伍，先给其他队友试加攻击，再看主输出能否顺利出手。控制与保护可能选中同一个人。"],
    ["阿莱克斯","生命上限与续航","对最大生命相关的技能，核对对手的生命上限和战斗中的实际目标，避免把损血后的排名当成进场排名。"],
    ["先知维伦","群体恢复","治疗价值要结合有效治疗、首次倒下的人和回合数判断。对手能封锁回复时，另测减伤或抢先输出。"],
    ["铜须","承伤顺序","用于替队友承担最高生命判定时，需要严格超过目标数值。调高生命也可能改变己方技能的选人。"]
  ];
  return {slots,stages,rules,packs,gems,guide};
})();
if (typeof module !== "undefined") module.exports=MTReference;
