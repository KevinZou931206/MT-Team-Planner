"use strict";
// Local, read-only helper for a JSON backup the player has chosen to share.
const fs=require("node:fs");
const {validate,budget,summary,ranking}=require("../src/model.js");
function report(d,view){
  const b=budget(d);
  if(view==="summary")return {
    heroes:d.heroes.length,items:Object.keys(d.stock).length,plans:d.plan.length,
    stale:b.stale.length,unresolved:b.unresolved.length,
    boxesNeeded:b.stale.length||b.unresolved.length?null:b.wanted,
    boxesMissing:b.stale.length?null:b.extra,battles:d.battles.length
  };
  if(view==="budget")return {
    prices:d.prices,stale:b.stale.length,lines:b.lines,
    groups:b.groups.map(({name,stock,reserved,total,used,extra})=>({name,stock,reserved,total,used,extra})),
    extra:b.stale.length?null:b.extra
  };
  if(view==="heroes")return d.heroes.map(h=>({
    name:h.name,alias:h.alias,grade:h.grade,level:h.level,role:h.role,hp:h.hp,atk:h.atk,power:h.power,
    ...summary(h),pet:h.pet?.name||null,
    slots:Object.entries(h.gear).map(([slot,g])=>({slot,name:g.name,stage:g.stage,level:g.level,stones:g.stones,open:g.open}))
  }));
  if(view==="teams")return d.teams.map((t,index)=>{
    const find=id=>d.heroes.find(h=>h.id===id);
    const cards=t.ids.map(find).filter(Boolean);
    const ranked=k=>ranking(cards,k)?.list.map(h=>({name:h.name,alias:h.alias,value:h[k]}))??null;
    return {team:index+1,count:cards.length,leader:find(t.leader)?.name||null,hp:ranked("hp"),atk:ranked("atk")};
  });
  throw new Error("可用视图为 summary、budget、heroes 或 teams。");
}
if(require.main===module){
  try{
    const [, ,file,view="summary"]=process.argv;
    if(!file)throw new Error("请指定本工具导出的 JSON 文件。");
    if(fs.statSync(file).size>16*1024*1024)throw new Error("备份过大。");
    const raw=fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"");
    const data=validate(JSON.parse(raw));
    console.log(JSON.stringify(report(data,view),null,2));
  }catch{
    console.error("无法生成报告。请检查文件、格式及视图名称。");
    console.error("node scripts/read.cjs <backup.json> [summary|budget|heroes|teams]");
    process.exitCode=1;
  }
}
module.exports={report};
