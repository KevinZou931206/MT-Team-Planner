"use strict";
function ranks(cards,key,title){
  const r=MT.ranking(cards,key);
  if(!r)return panel(title,empty(cards.length?"有队员的"+title.slice(0,2)+"待核，请在英雄档案补全。":"选择队友后显示排序。"));
  return panel(title,r.list.map((h,i)=>`<div class="rank">
    <b>${r.list.findIndex(x=>x[key]===h[key])+1}</b><span>${html(labelFor(h))}</span><strong>${num(h[key])}</strong>
    ${i===0?tag(r.leaders.length>1?"并列":"最高","green"):tag("超首位 +"+num(MT.above(r.list[0][key],h[key])))}</div>`).join(""),
    small(r.gap===null?"单人":r.gap?"领先 "+num(r.gap):"同值需回放确认"));
}
function teamSummary(cards){
  const total=cards.length&&cards.every(h=>h.power)?cards.reduce((a,h)=>a+h.power,0):null;
  return `<div class="profile lineup">${cards.map(h=>`<div class="person">${ident(h.name,db.heroes.indexOf(h))}<div><b>${html(labelFor(h))}</b>${small(h.pet?.name||"配宠待核")}</div></div>`).join("")}
    <div>${small("单卡战力合计")}<b>${num(total)}</b></div></div>`+
    `<div class="split">${ranks(cards,"hp","生命排名")}${ranks(cards,"atk","攻击排名")}</div>`;
}
function teamPage(){
  const t=db.teams[teamIndex],cards=t.ids.map(heroBy).filter(Boolean);
  const top=bar("阵容试算","根据录入的静态面板比较。进场增益、敌方技能与同值优先级请结合回放验证。",btn("编辑队伍","teamEdit","","primary","edit"))+
    tabs(db.teams.map((x,i)=>[String(i),x.name]),String(teamIndex),"switchTeam");
  const other=new Set(db.teams.filter(x=>x!==t).flatMap(x=>x.ids));
  const repeated=cards.filter(h=>other.has(h.id));
  return top+panel(t.name,`<div class="formation">${t.ids.map((id,i)=>{
    const h=heroBy(id);
    return `<button type="button" class="position ${h?"":"vacant"}" data-act="${h?"detail":"teamEdit"}" data-key="${html(id)}">
      ${small((i+1)+" 号位")}${h?ident(h.name,db.heroes.indexOf(h)):icon("plus",26)}
      <b>${h?html(labelFor(h)):"选英雄"}</b>${h&&id===t.leader?tag("队长","green"):small(h?.role||"")}</button>`;
  }).join("")}</div>`+notesList([["布阵备注",t.notes]])+
    (repeated.length?`<div class="tip">跨队重复使用了 ${html(repeated.map(labelFor).join("、"))}。若玩法要求三队互斥，请先换人。</div>`:""),
    cards.length?btn("试换宝石","tryGem","","primary small","gem"):btn("添加英雄","heroEdit","","soft small","plus"))+
    (cards.length?teamSummary(cards)+caption("“超首位”表示该卡严格超过当前第一所需的最小增量。若需保护输出，先核对敌方控制和己方保护是否都看最高攻击。"):"");
}
function editTeam(){
  if(!db.heroes.length){dialog("请先添加英雄",empty("档案为空。",btn("添加英雄","heroEdit","","primary","plus")));return;}
  const team=db.teams[teamIndex];
  dialog("编辑队伍",formGrid(field("队伍名 *","name",team.name,{required:true,wide:true})+
    team.ids.map((id,i)=>choose((i+1)+" 号位","id"+i,[["","空位"],...heroOptions()],id,'data-change="teamMember"')).join("")+
    `<div id="leader"></div>`+area("布阵备注","notes",team.notes,"队长技、先后手、保护对象与对手条件"))+`<div id="lineup-hint"></div>`,
    fd=>{
      const ids=team.ids.map((_,i)=>read(fd,"id"+i));
      commit(d=>{d.teams[teamIndex]={ids,leader:read(fd,"leader"),name:read(fd,"name"),notes:read(fd,"notes")};});
    },"保存队伍",true);
  teamHint(team.leader);
}
function teamHint(leader){
  const cards=unique($$('#editor [data-change="teamMember"]').map(el=>el.value).filter(Boolean)).map(heroBy);
  $("#leader").innerHTML=choose("队长","leader",[["","待选"],...cards.map(h=>[h.id,labelFor(h)])],leader);
  $("#lineup-hint").innerHTML=caption([["hp","最高生命"],["atk","最高攻击"]].map(([k,t])=>
    t+"　"+(MT.ranking(cards,k)?.leaders.map(labelFor).join("、")||"待核")).join("　　 "));
}
changes.teamMember=()=>teamHint($('#editor [name="leader"]').value);
function chooseGem(){
  const cards=db.teams[teamIndex].ids.map(heroBy).filter(Boolean);
  dialog("试换宝石",caption("只做单孔差值试算，不改英雄或背包。前提是当前面板已包含原宝石，且增减数值按 1 比 1 计入。")+
    formGrid(choose("试换英雄","subject",cards.map(h=>[h.id,labelFor(h)]),cards[0].id,'data-change="gemHero"')+
    `<div id="old-hole"></div>`+choose("新宝石","newtype",["攻击","生命","卸下"],"攻击",'data-change="gemType"')+
    numberField("新宝石加成","addition",gemValue("攻击",1),{attr:'data-input="trial"'})+
    `<div id="old-value" class="full"></div>`)+`<div id="trial"></div>`,null,"",true);
  refreshHoles();
}
function gemSlots(h){
  const list=[["","空孔模拟（不检查孔位）",null]];
  for(const [slot,g] of Object.entries(h.gear)){
    g.stones.forEach((s,i)=>{
      if(s.state==="未解锁"||s.state==="已镶嵌"&&!["生命","攻击"].includes(s.type))return;
      list.push([slot+i,slot+" "+(i+1)+" · "+stoneTitle(s),s]);
    });
  }
  return list;
}
function refreshHoles(){
  const h=heroBy($('#editor [name="subject"]').value);
  $("#old-hole").innerHTML=choose("当前孔位","hole",gemSlots(h),"",'data-change="gemHole"');
  refreshOld();
}
function oldGem(){
  const h=heroBy($('#editor [name="subject"]').value);
  return gemSlots(h).find(x=>x[0]===$('#editor [name="hole"]').value)[2];
}
function refreshOld(){
  const s=oldGem();
  $("#old-value").innerHTML=s?.state==="已镶嵌"?numberField("原"+s.type+"加成，试算时先减去","sub",s.value??gemValue(s.type,s.level),{attr:'data-input="trial"'}):"";
  gemTrial();
}
function gemTrial(){
  const fd=new FormData(editor.querySelector("form")),subject=read(fd,"subject"),type=read(fd,"newtype"),s=oldGem();
  const cards=db.teams[teamIndex].ids.map(heroBy).filter(Boolean);
  const key=t=>t==="生命"?"hp":"atk";
  const h=heroBy(subject),copy=clone(h);
  const panel=$("#trial");
  try{
    if(s?.state==="已镶嵌"){
      const n=valueOf(fd,"sub");
      MT.check(n!=null&&h[key(s.type)]>n,"请核对原宝石加成与面板值。");
      copy[key(s.type)]-=n;
    }
    if(type!=="卸下"){
      const n=valueOf(fd,"addition",1);
      MT.check(n!=null&&copy[key(type)]!=null,"请核对加成，并补齐该英雄的对应属性。");
      copy[key(type)]+=n;
    }
    const after=cards.map(x=>x.id===subject?copy:x);
    const leader=(a,k)=>MT.ranking(a,k)?.leaders.map(labelFor).join("、")||"待核";
    const rows=[["生命","hp"],["攻击","atk"]].map(([name,k])=>[name,num(h[k]),num(copy[k]),html(leader(cards,k)),html(leader(after,k))]);
    panel.innerHTML=table(["属性","换前","换后","原首位","新首位"],rows)+
      `<div class="split">${ranks(after,"hp","生命试算")}${ranks(after,"atk","攻击试算")}</div>`;
  }catch(e){panel.innerHTML=caption(e.message);}
}
Object.assign(changes,{gemHero:refreshHoles,gemHole:refreshOld,gemType:el=>{
  const input=$('#editor [name="addition"]');input.disabled=el.value==="卸下";input.value=gemValue(el.value,1)??"";gemTrial();
}});
inputs.trial=gemTrial;
Object.assign(actions,{teamEdit:editTeam,tryGem:chooseGem,switchTeam:i=>{teamIndex=Number(i);render();}});


const maxScore=Number.MAX_SAFE_INTEGER;
function battlesPage(){
  const rows=db.battles.map((row,i)=>({...row,i})).filter(r=>hit(r,filters.battle)).reverse().sort((a,b)=>b.day.localeCompare(a.day));
  const summary=["胜","负","平"].map(s=>rows.filter(r=>r.result===s).length+" "+s).join("　");
  return bar("战斗复盘","按日期记录对局。尽量固定对手、队伍和场景，一次只改一项。",btn("记录战报","battleEdit","","primary","plus"))+
    panel(summary,rows.length?rows.map(r=>`<div class="row-block"><div class="between"><h3>${tag(r.result,r.result==="胜"?"green":r.result==="负"?"amber":"")} ${html(r.rival||"未命名对手")}</h3>
      <div class="actions">${small(r.day)}${btn("编辑","battleEdit",r.i,"text","edit")}${btn("删除","battleDrop",r.i,"text red")}</div></div>
      <p>${html(r.team||"队伍待核")}</p>${small("伤害 "+num(r.damage)+"　治疗 "+num(r.heal))}
      ${notesList([["观察",r.notes]])}</div>`).join(""):empty(db.battles.length?"没有匹配记录。":"还没有战报，建议用代号记录对手。"),
    search("对手、阵容或关键词",filters.battle,"battle"));
}
function editBattle(i){
  const row=db.battles[i]||{day:day(),result:"胜",team:db.teams[teamIndex].ids.map(heroBy).filter(Boolean).map(labelFor).join("、").slice(0,180)};
  dialog("记录战报",formGrid(field("日期 *","day",row.day,{type:"date",required:true})+choose("结果","result",["胜","负","平"],row.result)+
    field("对手代号","rival",row.rival,{wide:true})+field("参战阵容","team",row.team,{limit:180,wide:true})+
    numberField("伤害","damage",row.damage,{max:maxScore})+numberField("治疗","heal",row.heal,{max:maxScore})+
    area("关键回合与调整","notes",row.notes,"最高攻击、最高生命、控制落点、首个阵亡、改动前后差异",4)),
    fd=>commit(d=>{
      const entry={day:read(fd,"day"),result:read(fd,"result"),rival:read(fd,"rival"),team:read(fd,"team"),
        damage:valueOf(fd,"damage",0,maxScore),heal:valueOf(fd,"heal",0,maxScore),notes:read(fd,"notes")};
      if(i==="")d.battles.push(entry);else d.battles[i]=entry;
    }));
}
const week=["周一","周二","周三","周四","周五","周六","周日"];
function bossPage(){
  const top=bar("世界首领","按星期维护各自的队伍、宠物和符文方案。得分手动更新。");
  return top+panel("每周方案",db.boss.map((r,i)=>`<div class="row-block"><div class="between">
    <h3>${week[i]}　${r.score==null?"":tag("得分 "+num(r.score),"green")}</h3>${btn("编辑方案","bossEdit",i,"soft small","edit")}</div>
    ${notesList([["队伍",r.team],["宠物",r.pet],["符文",r.runes],["打法",r.notes]])||small("尚无记录")}</div>`).join(""));
}
function editBoss(i){
  const r=db.boss[i];
  dialog(week[i]+" · 首领方案",formGrid(area("参战阵容","team",r.team)+area("宠物","pet",r.pet)+area("符文与雕文","runes",r.runes)+
    area("首领与打法","notes",r.notes)+numberField("得分","score",r.score,{max:maxScore})),
    fd=>commit(d=>{
      d.boss[i]={team:read(fd,"team"),pet:read(fd,"pet"),runes:read(fd,"runes"),notes:read(fd,"notes"),score:valueOf(fd,"score",0,maxScore)};
    }));
}
function bookPage(){
  const list=MT.guide.filter(row=>hit(row,filters.guide));
  return bar("机制手册","这些是排查思路。技能分支、装备、回合和版本会影响结果，请按当前技能文字和回放核实。",btn("阵容试算","go","team","soft","team"))+
    panel("对局观察 · "+list.length,list.length?`<div class="guide-grid">${list.map(([name,topic,body],i)=>`<article>
      <div class="person">${ident(name,i)}<div><h3>${html(name)}</h3>${small(topic)}</div></div><p>${html(body)}</p></article>`).join("")}</div>`:empty("没有匹配的主题。"),
    search("搜索英雄或机制",filters.guide,"guide"))+
    panel("宝石参考增量",caption("未列出的等级请按实物录入。实际换装后还需核对队长技、增益和生效状态。")+
      table(["宝石",...[1,2,3,4,5,6].map(i=>i+" 级")],Object.entries(MT.gems).map(([k,v])=>[html(k),...[1,2,3,4,5,6].map(i=>num(v[i]))])));
}
Object.assign(actions,{battleEdit:editBattle,battleDrop:i=>confirmChange("删除这一场战报","确认后移除该记录。",()=>commit(d=>d.battles.splice(Number(i),1))),bossEdit:editBoss});
